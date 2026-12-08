const net = require('net');
const tls = require('tls');

function extractEmailAddress(addr) {
  const s = String(addr || '').trim();
  const m = s.match(/<([^>]+)>/);
  return (m ? m[1] : s).trim();
}

function dotStuff(text) {
  return String(text || '')
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .split('\n')
    .map((line) => (line.startsWith('.') ? '.' + line : line))
    .join('\r\n');
}

function createResponseReader(socket) {
  let buffer = '';
  const waiters = [];

  const flush = () => {
    while (waiters.length > 0) {
      const lines = buffer.split(/\r?\n/);
      // Need at least one complete line ending in \n
      if (lines.length < 2) break;
      let completeIdx = -1;
      for (let i = 0; i < lines.length - 1; i++) {
        const line = lines[i];
        // SMTP final response line has space after 3-digit code: "250 OK"
        if (/^\d{3} /.test(line)) {
          completeIdx = i;
          break;
        }
      }
      if (completeIdx === -1) break;
      const matchedLines = lines.slice(0, completeIdx + 1);
      buffer = lines.slice(completeIdx + 1).join('\n');
      const fullText = matchedLines.join('\n');
      const code = parseInt(matchedLines[matchedLines.length - 1].slice(0, 3), 10);
      const { resolve } = waiters.shift();
      resolve({ code, message: fullText });
    }
  };

  const onData = (chunk) => {
    buffer += chunk.toString('utf8');
    flush();
  };

  socket.on('data', onData);

  return {
    readResponse(timeoutMs = 15000) {
      return new Promise((resolve, reject) => {
        const timer = setTimeout(() => {
          const idx = waiters.findIndex((w) => w.resolve === wrappedResolve);
          if (idx !== -1) waiters.splice(idx, 1);
          reject(new Error('SMTP response timeout'));
        }, timeoutMs);

        const wrappedResolve = (val) => {
          clearTimeout(timer);
          resolve(val);
        };

        waiters.push({ resolve: wrappedResolve, reject });
        flush();
      });
    },
    detach() {
      socket.off('data', onData);
    },
  };
}

function connectSocket({ host, port, useImplicitTls, timeoutMs = 15000 }) {
  return new Promise((resolve, reject) => {
    const onError = (err) => reject(err);
    const socket = useImplicitTls
      ? tls.connect({ host, port, servername: host, rejectUnauthorized: false }, () => {
          socket.off('error', onError);
          resolve(socket);
        })
      : net.createConnection({ host, port }, () => {
          socket.off('error', onError);
          resolve(socket);
        });
    socket.setTimeout(timeoutMs, () => {
      socket.destroy(new Error('SMTP connection timeout'));
    });
    socket.on('error', onError);
  });
}

function upgradeToTls(plainSocket, host) {
  return new Promise((resolve, reject) => {
    const tlsSocket = tls.connect(
      { socket: plainSocket, servername: host, rejectUnauthorized: false },
      () => resolve(tlsSocket)
    );
    tlsSocket.on('error', reject);
  });
}

async function sendSmtpMail({
  host,
  port,
  secure = 'starttls',
  user = '',
  pass = '',
  from,
  to,
  replyTo,
  subject,
  text,
}) {
  const cleanHost = String(host || '').trim();
  const cleanPort = Number(port) || 587;
  if (!cleanHost) throw new Error('SMTP host is required.');
  if (!to) throw new Error('Recipient email is required.');

  const useImplicitTls = secure === 'tls' || secure === true || (secure !== 'none' && secure !== 'starttls' && cleanPort === 465);
  const useStartTls = !useImplicitTls && (secure === 'starttls' || (secure !== 'none' && cleanPort === 587));

  let socket = await connectSocket({ host: cleanHost, port: cleanPort, useImplicitTls });
  let reader = createResponseReader(socket);

  const sendCmd = async (cmd, expectedCodes) => {
    if (cmd !== null) {
      socket.write(cmd + '\r\n');
    }
    const res = await reader.readResponse();
    if (expectedCodes && !expectedCodes.includes(res.code)) {
      throw new Error(`SMTP error (${res.code}): ${res.message}`);
    }
    return res;
  };

  try {
    await sendCmd(null, [220]);
    const ehloRes = await sendCmd(`EHLO localhost`, [250]);

    if (useStartTls) {
      if (!/STARTTLS/i.test(ehloRes.message)) {
        throw new Error('SMTP server does not support STARTTLS on this port.');
      }
      await sendCmd('STARTTLS', [220]);
      reader.detach();
      socket = await upgradeToTls(socket, cleanHost);
      reader = createResponseReader(socket);
      await sendCmd(`EHLO localhost`, [250]);
    }

    const cleanUser = String(user || '').trim();
    const cleanPass = String(pass || '');
    if (cleanUser && cleanPass) {
      const loginStart = await sendCmd('AUTH LOGIN', [334, 503, 504]);
      if (loginStart.code === 334) {
        await sendCmd(Buffer.from(cleanUser, 'utf8').toString('base64'), [334]);
        await sendCmd(Buffer.from(cleanPass, 'utf8').toString('base64'), [235]);
      } else {
        const plainToken = Buffer.from(`\0${cleanUser}\0${cleanPass}`, 'utf8').toString('base64');
        await sendCmd(`AUTH PLAIN ${plainToken}`, [235]);
      }
    }

    const fromAddr = extractEmailAddress(from || cleanUser || `noreply@${cleanHost}`);
    const toList = Array.isArray(to) ? to : [to];
    const cleanTo = toList.map(extractEmailAddress).filter(Boolean);
    if (!cleanTo.length) throw new Error('Valid recipient email is required.');

    await sendCmd(`MAIL FROM:<${fromAddr}>`, [250]);
    for (const rcpt of cleanTo) {
      await sendCmd(`RCPT TO:<${rcpt}>`, [250, 251]);
    }
    await sendCmd('DATA', [354]);

    const headers = [
      `From: ${from || fromAddr}`,
      `To: ${cleanTo.join(', ')}`,
      replyTo ? `Reply-To: ${replyTo}` : null,
      `Subject: =?UTF-8?B?${Buffer.from(String(subject || 'Message'), 'utf8').toString('base64')}?=`,
      `Date: ${new Date().toUTCString()}`,
      'MIME-Version: 1.0',
      'Content-Type: text/plain; charset=UTF-8',
      'Content-Transfer-Encoding: 8bit',
    ].filter(Boolean);

    const payload = `${headers.join('\r\n')}\r\n\r\n${dotStuff(text || '')}\r\n.`;
    await sendCmd(payload, [250]);
    try {
      await sendCmd('QUIT', [221]);
    } catch {}
    return { ok: true };
  } finally {
    try {
      reader.detach();
      socket.end();
    } catch {}
  }
}

module.exports = { sendSmtpMail };

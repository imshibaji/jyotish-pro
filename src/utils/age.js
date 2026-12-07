export function calculateExactAge(birthDateStr, refDate = new Date()) {
  if (!birthDateStr || typeof birthDateStr !== 'string') return null;
  const m = birthDateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!m) return null;

  const by = Number(m[1]);
  const bm = Number(m[2]);
  const bd = Number(m[3]);
  if (!by || bm < 1 || bm > 12 || bd < 1 || bd > 31) return null;

  const ty = refDate.getFullYear();
  const tm = refDate.getMonth() + 1;
  const td = refDate.getDate();

  const birth = new Date(by, bm - 1, bd);
  const today = new Date(ty, tm - 1, td);
  if (Number.isNaN(birth.getTime()) || birth > today) return null;

  let years = ty - by;
  let months = tm - bm;
  let days = td - bd;

  if (days < 0) {
    months -= 1;
    const daysInPrevMonth = new Date(ty, tm - 1, 0).getDate();
    days += daysInPrevMonth;
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }

  return { years, months, days };
}

export function formatExactAge(birthDateStr, tr = (s) => s, refDate = new Date()) {
  const age = calculateExactAge(birthDateStr, refDate);
  if (!age) return '';
  return `${age.years} ${tr('বছর')} ${age.months} ${tr('মাস')} ${age.days} ${tr('দিন')}`;
}

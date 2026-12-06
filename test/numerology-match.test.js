// সংখ্যাতত্ত্ব মিলান: ব্যবসার নাম, গাড়ি, ফোন ও সম্পত্তির নম্বর মালিকের সংখ্যার সাথে
const { computeNumerologyMatch, computeNumerologyReport } = require('../server/numerology');
let fails = 0;
const ok = (c, m) => { if (!c) fails++; console.log((c ? 'PASS' : 'FAIL') + '  ' + m); };

const owner = { date: '1990-05-15', gender: 'male', name: 'Shibaji Debnath' };
const base = computeNumerologyReport(owner);
const R = computeNumerologyMatch({ ...owner, businessNames: 'Shibaji Infotech\nSun Traders', vehicles: 'WB 02 AB 1234', phones: '9830012345, 9876543210', properties: 'Flat 12B' });

ok(R.owner.mulank === base.mulank && R.owner.bhagyank === base.bhagyank, 'owner numbers match the main numerology report');
ok(R.owner.nameNumber === base.nameReport.chaldean.number, 'owner name number matches the name report');
ok(R.business.length === 2, 'two business names evaluated');
const b = R.business[0];
ok(b.chaldean.sum === 52 && b.chaldean.root === 7, 'Chaldean total/root of "Shibaji Infotech" is 52 -> 7');
ok(['excellent', 'good', 'average', 'poor'].includes(b.relation.rating) && b.relation.percent >= 5 && b.relation.percent <= 98, 'business rating and percent are in range');
ok(typeof b.verdict === 'string' && b.verdict.length > 20 && b.suitedBusiness, 'business verdict and suited business present');
ok(R.items.length === 4, 'vehicle + 2 phones + property evaluated');
const veh = R.items.find((i) => i.kind === 'vehicle');
ok(veh.total === 12 && veh.root === 3, 'vehicle WB 02 AB 1234: only digits count -> 0+2+1+2+3+4 = 12 -> 3');
const ph = R.items.filter((i) => i.kind === 'phone');
ok(ph[0].total === 35 && ph[0].root === 8, 'phone 9830012345 -> 35 -> 8');
ok(ph[1].root === 9 && ph[1].lastDigit === 0, 'phone 9876543210 -> root 9, last digit 0');
const prop = R.items.find((i) => i.kind === 'property');
ok(prop.total === 5 && prop.root === 5, 'property "Flat 12B": the word "Flat" is ignored, 1+2+B(2) = 5');
ok(prop.relation.rating === 'excellent' || prop.relation.rating === 'good', 'number 5 (friend of the owner) rates well');

// a number equal to the owner's own numbers is strongly positive; an enemy number is negative
const self = computeNumerologyMatch({ ...owner, vehicles: String(base.luckyNumbers[0] || 5) }).items[0];
ok(self.relation.score > 0, 'a lucky number scores positively');
const enemyNum = base.avoidNumbers[0];
const enemy = computeNumerologyMatch({ ...owner, phones: String(enemyNum) }).items[0];
ok(enemy.relation.score < base.avoidNumbers.length * 10 && enemy.relation.score <= self.relation.score, 'an avoided number never scores above a lucky one');

// validation
ok(computeNumerologyMatch({ name: 'X', businessNames: 'Abc' }).error, 'missing birth date is reported');
ok(computeNumerologyMatch({ ...owner, businessNames: '', vehicles: '', phones: 'abc' }).items.length === 0, 'no digits -> nothing to evaluate');

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);

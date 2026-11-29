const grades = {
  origins: { color: [206, 139, 61], amount: .09 },
  crossroads: { color: [241, 214, 168], amount: .08 },
  sultanates: { color: [165, 130, 118], amount: .07 },
  gurus: { color: [241, 189, 108], amount: .08 },
  khalsa: { color: [142, 134, 141], amount: .06 },
  empire: { color: [184, 108, 64], amount: .09 },
  colonial: { color: [125, 151, 184], amount: .1 },
  modern: { color: [240, 230, 208], amount: .08 },
};

export function eraGrade(era) {
  return grades[era] ?? grades.khalsa;
}

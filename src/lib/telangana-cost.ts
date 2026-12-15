export interface CostSheetInput {
  agreementValue: number;
  govtGuidelineValue: number;
  jurisdiction: "ghmc" | "gram_panchayat" | string;
  hasOc: boolean;
  superBuiltupSqft: number;
  monthlyMaintenance: number;
  carParkingFee: number;
  clubhouseFee: number;
  corpusFundPerSqft: number;
  legalCharges: number;
}

export interface CostSheetBreakdown {
  agreementValue: number;
  govtGuidelineValue: number;
  taxableValue: number;
  jurisdictionLabel: string;
  stampDuty: number;
  transferDuty: number;
  registrationFee: number;
  mutationFee: number;
  userCharges: number;
  gstRatePct: number;
  gstAmount: number;
  carParkingFee: number;
  clubhouseFee: number;
  corpusFund: number;
  advanceMaintenance24m: number;
  legalCharges: number;
  totalGovtDuties: number;
  totalExtras: number;
  allInclusiveTotal: number;
}

export function calculateTelanganaCostSheet(input: CostSheetInput): CostSheetBreakdown {
  const agreementValue = Math.max(0, Math.round(input.agreementValue));
  const govtGuidelineValue = Math.max(0, Math.round(input.govtGuidelineValue || agreementValue * 0.72));
  const taxableValue = Math.max(agreementValue, govtGuidelineValue);
  const isGhmc = input.jurisdiction !== "gram_panchayat";

  const stampDuty = Math.round(taxableValue * 0.055);
  const transferDuty = isGhmc ? Math.round(taxableValue * 0.015) : 0;
  const registrationFee = Math.round(taxableValue * (isGhmc ? 0.005 : 0.02));
  const mutationFee = Math.round(taxableValue * 0.001);
  const userCharges = 550;

  let gstRatePct = 0;
  if (!input.hasOc) {
    gstRatePct = agreementValue <= 4500000 ? 1 : 5;
  }
  const gstAmount = Math.round(agreementValue * (gstRatePct / 100));

  const carParkingFee = Math.round(input.carParkingFee ?? 400000);
  const clubhouseFee = Math.round(input.clubhouseFee ?? 250000);
  const corpusFund = Math.round((input.corpusFundPerSqft ?? 75) * (input.superBuiltupSqft || 0));
  const advanceMaintenance24m = Math.round((input.monthlyMaintenance || 0) * 24);
  const legalCharges = Math.round(input.legalCharges ?? 35000);

  const totalGovtDuties =
    stampDuty + transferDuty + registrationFee + mutationFee + userCharges + gstAmount;
  const totalExtras =
    carParkingFee + clubhouseFee + corpusFund + advanceMaintenance24m + legalCharges;

  return {
    agreementValue,
    govtGuidelineValue,
    taxableValue,
    jurisdictionLabel: isGhmc ? "GHMC / Municipal" : "Gram Panchayat",
    stampDuty,
    transferDuty,
    registrationFee,
    mutationFee,
    userCharges,
    gstRatePct,
    gstAmount,
    carParkingFee,
    clubhouseFee,
    corpusFund,
    advanceMaintenance24m,
    legalCharges,
    totalGovtDuties,
    totalExtras,
    allInclusiveTotal: agreementValue + totalGovtDuties + totalExtras,
  };
}

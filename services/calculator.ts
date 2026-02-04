
import { SimulationInputs, SimulationResult } from '../types';

/**
 * Incoterms 2020 기준 수출 가격 계산기
 */
export const calculatePricing = (inputs: SimulationInputs): SimulationResult => {
  const {
    productCostKRW,
    marginRate,
    exchangeRateJPY,
    exchangeRateUSD,
    logisticsInlandKRW,
    logisticsGlobalUSD,
    logisticsJapanInlandJPY,
    importDutyRate,
    consumptionTaxRate,
    msrpJPY,
  } = inputs;

  const logic: string[] = [];

  // 1. EXW (Ex Works) - 공장 인도 조건
  // 수출자의 수익이 포함된 공장 출고가
  const exwKRW = productCostKRW * (1 + marginRate / 100);
  const exwJPY = exwKRW / exchangeRateJPY;
  logic.push(`[EXW] 공장인도가(KRW) = 원가(${productCostKRW.toLocaleString()}) + 마진(${marginRate}%) = ${exwKRW.toLocaleString()}`);

  // 2. FOB (Free On Board) - 본선 인도 조건
  // EXW + 한국 내 내륙운송 및 수출통관 비용
  const fobKRW = exwKRW + logisticsInlandKRW;
  const fobUSD = fobKRW / exchangeRateUSD;
  const fobJPY = fobKRW / exchangeRateJPY;
  logic.push(`[FOB] 본선인도가(KRW) = EXW + 한국내륙물류/통관비(${logisticsInlandKRW.toLocaleString()}) = ${fobKRW.toLocaleString()}`);

  // 3. CIF (Cost, Insurance, and Freight) - 운임/보험료 포함 인도 조건
  // FOB + 국제운송비(USD) 및 보험료
  const globalFreightKRW = logisticsGlobalUSD * exchangeRateUSD;
  const cifKRW = fobKRW + globalFreightKRW;
  const cifUSD = cifKRW / exchangeRateUSD;
  const cifJPY = cifKRW / exchangeRateJPY;
  logic.push(`[CIF] 운임포함인도가(KRW) = FOB + 국제운송비($${logisticsGlobalUSD} -> ₩${Math.round(globalFreightKRW).toLocaleString()}) = ${cifKRW.toLocaleString()}`);

  // 4. DDP (Delivered Duty Paid) - 관세지급 인도 조건
  // CIF + 수입관세 + 소비세 + 일본 내 내륙운송비
  const dutyAmountJPY = cifJPY * (importDutyRate / 100);
  const consumptionTaxBaseJPY = cifJPY + dutyAmountJPY;
  const consumptionTaxJPY = consumptionTaxBaseJPY * (consumptionTaxRate / 100);
  
  // DDP는 바이어의 지정 장소(창고)까지 모든 비용을 수출자가 지불
  const ddpJPY = cifJPY + dutyAmountJPY + consumptionTaxJPY + logisticsJapanInlandJPY;
  
  logic.push(`관세(JPY) = CIF(${cifJPY.toFixed(2)}) × 관세율(${importDutyRate}%) = ${dutyAmountJPY.toFixed(2)}`);
  logic.push(`소비세(JPY) = (CIF+관세) × 소비세율(${consumptionTaxRate}%) = ${consumptionTaxJPY.toFixed(2)}`);
  logic.push(`[DDP] 관세지급인도가(JPY) = CIF + 세금 + 일본내륙운송(${logisticsJapanInlandJPY.toLocaleString()}) = ${ddpJPY.toFixed(2)}`);

  // 5. 바이어 수익성 분석
  const buyerMarginAmount = msrpJPY - ddpJPY;
  const buyerMarginRate = (buyerMarginAmount / msrpJPY) * 100;
  logic.push(`바이어 최종 마진 = 현지판매가(${msrpJPY.toLocaleString()}) - 매입원가(DDP) = ${buyerMarginAmount.toFixed(2)} JPY (${buyerMarginRate.toFixed(2)}%)`);

  return {
    exwKRW: Math.round(exwKRW * 100) / 100,
    exwJPY: Math.round(exwJPY * 100) / 100,
    fobKRW: Math.round(fobKRW * 100) / 100,
    fobUSD: Math.round(fobUSD * 100) / 100,
    fobJPY: Math.round(fobJPY * 100) / 100,
    cifKRW: Math.round(cifKRW * 100) / 100,
    cifUSD: Math.round(cifUSD * 100) / 100,
    cifJPY: Math.round(cifJPY * 100) / 100,
    ddpJPY: Math.round(ddpJPY * 100) / 100,
    buyerMarginAmount: Math.round(buyerMarginAmount * 100) / 100,
    buyerMarginRate: Math.round(buyerMarginRate * 100) / 100,
    logic,
  };
};

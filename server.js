const express = require('express');
const cors = require('cors');

const app = express();
const PORT = 8875;

app.use(cors());
app.use(express.json());

function validateParams(body) {
  const { discountRate, estimatedFootfall, avgUnitPrice, costRate, fixedCost } = body;

  if (discountRate === undefined || estimatedFootfall === undefined || avgUnitPrice === undefined || costRate === undefined || fixedCost === undefined) {
    return { valid: false, message: '缺少必要参数：discountRate（折扣比例）、estimatedFootfall（预估客流）、avgUnitPrice（单品平均售价）、costRate（商品成本率）、fixedCost（活动固定投入）' };
  }

  const dr = Number(discountRate);
  const ef = Number(estimatedFootfall);
  const aup = Number(avgUnitPrice);
  const cr = Number(costRate);
  const fc = Number(fixedCost);

  if (isNaN(dr) || isNaN(ef) || isNaN(aup) || isNaN(cr) || isNaN(fc)) {
    return { valid: false, message: '参数必须为有效数字' };
  }

  if (dr <= 0 || dr > 1) {
    return { valid: false, message: '折扣比例必须在 (0, 1] 之间，例如 0.8 表示 8 折' };
  }

  if (ef <= 0) {
    return { valid: false, message: '预估客流必须大于 0' };
  }

  if (aup <= 0) {
    return { valid: false, message: '单品平均售价必须大于 0' };
  }

  if (cr < 0 || cr > 100) {
    return { valid: false, message: '商品成本率必须在 [0, 100] 之间' };
  }

  if (fc < 0 || fc > 50000) {
    return { valid: false, message: '活动固定投入必须在 [0, 50000] 之间' };
  }

  return { valid: true, values: { discountRate: dr, estimatedFootfall: ef, avgUnitPrice: aup, costRate: cr, fixedCost: fc } };
}

function calculatePromotion(discountRate, estimatedFootfall, avgUnitPrice, costRate, fixedCost) {
  const originalRevenue = estimatedFootfall * avgUnitPrice;
  const promotionRevenue = estimatedFootfall * avgUnitPrice * discountRate;
  const totalDiscountCost = originalRevenue - promotionRevenue;
  const revenueDiff = promotionRevenue - originalRevenue;
  const revenueDiffPercent = originalRevenue > 0 ? (revenueDiff / originalRevenue) * 100 : 0;

  const costRatio = costRate / 100;
  const unitCost = avgUnitPrice * costRatio;
  const originalGrossProfit = (avgUnitPrice - unitCost) * estimatedFootfall;
  const rawPromotionGrossProfit = (avgUnitPrice * discountRate - unitCost) * estimatedFootfall;
  const promotionGrossProfit = rawPromotionGrossProfit - fixedCost;
  const grossProfitDiff = promotionGrossProfit - originalGrossProfit;
  const grossProfitDiffPercent = originalGrossProfit > 0 ? (grossProfitDiff / originalGrossProfit) * 100 : 0;

  const originalGrossMargin = originalRevenue > 0 ? (originalGrossProfit / originalRevenue) * 100 : 0;
  const promotionGrossMargin = promotionRevenue > 0 ? (promotionGrossProfit / promotionRevenue) * 100 : 0;

  const breakEvenDiscount = originalRevenue > 0 ? ((costRatio * originalRevenue + fixedCost) / originalRevenue) * 100 : costRate;
  const isLoss = promotionGrossProfit < 0;

  return {
    discountRate,
    estimatedFootfall,
    avgUnitPrice,
    costRate,
    fixedCost,
    originalRevenue: Number(originalRevenue.toFixed(2)),
    promotionRevenue: Number(promotionRevenue.toFixed(2)),
    totalDiscountCost: Number(totalDiscountCost.toFixed(2)),
    revenueDiff: Number(revenueDiff.toFixed(2)),
    revenueDiffPercent: Number(revenueDiffPercent.toFixed(2)),
    originalGrossProfit: Number(originalGrossProfit.toFixed(2)),
    promotionGrossProfit: Number(promotionGrossProfit.toFixed(2)),
    grossProfitDiff: Number(grossProfitDiff.toFixed(2)),
    grossProfitDiffPercent: Number(grossProfitDiffPercent.toFixed(2)),
    originalGrossMargin: Number(originalGrossMargin.toFixed(2)),
    promotionGrossMargin: Number(promotionGrossMargin.toFixed(2)),
    breakEvenDiscount: Number(breakEvenDiscount.toFixed(2)),
    isLoss,
    timestamp: new Date().toISOString()
  };
}

app.post('/api/calculate', (req, res) => {
  const validation = validateParams(req.body);
  if (!validation.valid) {
    return res.status(400).json({ success: false, error: validation.message });
  }

  const { discountRate, estimatedFootfall, avgUnitPrice, costRate, fixedCost } = validation.values;
  const result = calculatePromotion(discountRate, estimatedFootfall, avgUnitPrice, costRate, fixedCost);

  res.json({ success: true, data: result });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', service: 'promotion-cost-calculator', port: PORT });
});

app.listen(PORT, () => {
  console.log(`促销成本测算服务已启动: http://localhost:${PORT}`);
  console.log(`健康检查: http://localhost:${PORT}/api/health`);
  console.log(`测算接口: POST http://localhost:${PORT}/api/calculate`);
});

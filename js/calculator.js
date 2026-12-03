/**
 * RupeeEMI — Pure EMI Calculation & Amortization Engine
 * No external dependencies. Works in browser globals and Node.js (for testing).
 */
(function (root, factory) {
  if (typeof module === "object" && module.exports) {
    module.exports = factory();
  } else {
    root.EMICalc = factory();
  }
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const inrZeroDecimals = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  });

  const inrTwoDecimals = new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  const indianNumberFormatter = new Intl.NumberFormat("en-IN", {
    maximumFractionDigits: 0,
  });

  /**
   * Formats a rupee value using Indian numbering (e.g., ₹12,34,567).
   * @param {number} value
   * @param {number} [decimals=0]
   * @returns {string}
   */
  function formatINR(value, decimals = 0) {
    const safe = Math.abs(value) < 0.005 ? 0 : value;
    return decimals === 2
      ? inrTwoDecimals.format(safe)
      : inrZeroDecimals.format(Math.round(safe));
  }

  /**
   * Formats a plain number in Indian grouping (e.g., 10,00,000).
   * @param {number} value
   * @returns {string}
   */
  function formatNumberIN(value) {
    return indianNumberFormatter.format(Math.round(value));
  }

  /**
   * Computes monthly EMI using standard reducing-balance formula:
   * EMI = P * r * (1 + r)^n / ((1 + r)^n - 1)
   * Handles 0% interest cleanly with EMI = P / n.
   *
   * @param {number} principal Loan amount in INR
   * @param {number} annualRate Annual interest rate in percent (e.g. 8.5)
   * @param {number} months Loan tenure in months
   * @returns {{ emi: number, monthlyRate: number, months: number }}
   */
  function calculateEMI(principal, annualRate, months) {
    if (!Number.isFinite(principal) || principal <= 0) {
      throw new RangeError("Loan amount must be greater than 0.");
    }
    if (!Number.isFinite(annualRate) || annualRate < 0) {
      throw new RangeError("Interest rate cannot be negative.");
    }
    if (!Number.isFinite(months) || months < 1) {
      throw new RangeError("Loan tenure must be at least 1 month.");
    }

    const n = Math.round(months);
    const r = annualRate / 12 / 100;

    let emi;
    if (r === 0) {
      emi = principal / n;
    } else {
      const growthFactor = Math.pow(1 + r, n);
      emi = (principal * r * growthFactor) / (growthFactor - 1);
    }

    return { emi, monthlyRate: r, months: n };
  }

  /**
   * Runs a month-by-month amortization simulation.
   * @private
   */
  function simulateSchedule(principal, monthlyRate, months, baseEmi, extraPrepayment) {
    let balance = principal;
    let totalInterest = 0;
    let totalPayment = 0;
    const flatMonths = [];
    const yearMap = new Map();

    let monthIndex = 1;
    // Safety cap prevents infinite loops on malformed inputs
    const maxIterations = Math.max(months * 2, 1200);

    while (balance > 1e-6 && monthIndex <= maxIterations) {
      const interestPaid = monthlyRate === 0 ? 0 : balance * monthlyRate;
      const targetPayment = baseEmi + extraPrepayment;

      let principalPaid;
      let actualPayment;
      let closingBalance;

      // Final scheduled month (when no prepayment) or balance payoff month
      const isFinalScheduled = extraPrepayment === 0 && monthIndex === months;
      if (isFinalScheduled || balance + interestPaid <= targetPayment) {
        principalPaid = balance;
        actualPayment = balance + interestPaid;
        closingBalance = 0;
      } else {
        actualPayment = targetPayment;
        principalPaid = Math.max(0, actualPayment - interestPaid);
        closingBalance = Math.max(0, balance - principalPaid);
      }

      const year = Math.ceil(monthIndex / 12);
      const monthInYear = ((monthIndex - 1) % 12) + 1;

      const row = {
        monthIndex,
        year,
        monthInYear,
        openingBalance: balance,
        payment: actualPayment,
        principalPaid,
        interestPaid,
        closingBalance,
      };

      flatMonths.push(row);

      if (!yearMap.has(year)) {
        yearMap.set(year, {
          year,
          openingBalance: balance,
          payment: 0,
          principalPaid: 0,
          interestPaid: 0,
          closingBalance,
          months: [],
        });
      }

      const yearEntry = yearMap.get(year);
      yearEntry.payment += actualPayment;
      yearEntry.principalPaid += principalPaid;
      yearEntry.interestPaid += interestPaid;
      yearEntry.closingBalance = closingBalance;
      yearEntry.months.push(row);

      totalInterest += interestPaid;
      totalPayment += actualPayment;
      balance = closingBalance;
      monthIndex += 1;
    }

    return {
      totalInterest,
      totalPayment,
      actualMonths: flatMonths.length,
      years: Array.from(yearMap.values()),
      flatMonths,
    };
  }

  /**
   * Builds full EMI summary, prepayment savings, and year/month amortization schedule.
   *
   * @param {number} principal
   * @param {number} annualRate
   * @param {number} months
   * @param {number} [extraMonthlyPrepayment=0]
   */
  function buildAmortizationSchedule(
    principal,
    annualRate,
    months,
    extraMonthlyPrepayment = 0
  ) {
    const prepayment = Math.max(0, Number(extraMonthlyPrepayment) || 0);
    const { emi, monthlyRate, months: totalMonths } = calculateEMI(
      principal,
      annualRate,
      months
    );

    const baseline = simulateSchedule(principal, monthlyRate, totalMonths, emi, 0);
    const active =
      prepayment > 0
        ? simulateSchedule(principal, monthlyRate, totalMonths, emi, prepayment)
        : baseline;

    const totalPayment = active.totalPayment;
    const principalPct = totalPayment > 0 ? (principal / totalPayment) * 100 : 100;
    const interestPct = totalPayment > 0 ? (active.totalInterest / totalPayment) * 100 : 0;

    return {
      principal,
      annualRate,
      scheduledMonths: totalMonths,
      actualMonths: active.actualMonths,
      prepayment,
      emi,
      totalInterest: active.totalInterest,
      totalPayment,
      principalPct,
      interestPct,
      monthsSaved: Math.max(0, baseline.actualMonths - active.actualMonths),
      interestSaved: Math.max(0, baseline.totalInterest - active.totalInterest),
      years: active.years,
      flatMonths: active.flatMonths,
    };
  }

  /**
   * Serializes the amortization schedule to CSV format.
   * @param {ReturnType<typeof buildAmortizationSchedule>} result
   * @returns {string}
   */
  function scheduleToCSV(result) {
    const headers = [
      "Year",
      "Month",
      "Opening Balance (INR)",
      "Total Payment (INR)",
      "Principal Paid (INR)",
      "Interest Paid (INR)",
      "Closing Balance (INR)",
    ];

    const lines = [headers.join(",")];

    for (const row of result.flatMonths) {
      lines.push(
        [
          row.year,
          row.monthIndex,
          row.openingBalance.toFixed(2),
          row.payment.toFixed(2),
          row.principalPaid.toFixed(2),
          row.interestPaid.toFixed(2),
          row.closingBalance.toFixed(2),
        ].join(",")
      );
    }

    return lines.join("\r\n");
  }

  return {
    formatINR,
    formatNumberIN,
    calculateEMI,
    buildAmortizationSchedule,
    scheduleToCSV,
  };
});

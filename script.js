// Utility: format currency
const fmt = (num) => {
  if (!isFinite(num)) return "₹ 0.00";
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 2
  }).format(num);
};

const el = (id) => document.getElementById(id);

function calculateEMI(principal, annualRate, months) {
  const monthlyRate = annualRate / 12 / 100;
  if (monthlyRate === 0) {
    return {
      emi: principal / months,
      totalPayment: principal,
      totalInterest: 0
    };
  }
  const r = monthlyRate;
  const n = months;
  const emi = (principal * r * Math.pow(1 + r, n)) / (Math.pow(1 + r, n) - 1);
  const totalPayment = emi * n;
  const totalInterest = totalPayment - principal;
  return { emi, totalPayment, totalInterest };
}

function buildAmortization(principal, annualRate, months, emi) {
  const monthlyRate = annualRate / 12 / 100;
  let balance = principal;
  const schedule = [];
  for (let m = 1; m <= months; m++) {
    const interest = balance * monthlyRate;
    const principalPaid = Math.min(Math.max(emi - interest, 0), balance);
    balance = balance - principalPaid;
    schedule.push({
      month: m,
      principalPaid: principalPaid,
      interest: interest,
      remaining: Math.max(balance, 0)
    });
  }
  return schedule;
}

function renderResults(obj, months) {
  el("emi").textContent = fmt(obj.emi);
  el("totalInterest").textContent = fmt(obj.totalInterest);
  el("totalPayment").textContent = fmt(obj.totalPayment);
}

function renderTable(schedule) {
  const tbody = el("amortTable").querySelector("tbody");
  tbody.innerHTML = "";
  schedule.forEach((row) => {
    const tr = document.createElement("tr");
    tr.innerHTML = `<td style="text-align:left">${row.month}</td><td>${fmt(row.principalPaid)}</td><td>${fmt(row.interest)}</td><td>${fmt(row.remaining)}</td>`;
    tbody.appendChild(tr);
  });
}

function getInputs() {
  const p = parseFloat(el("principal").value) || 0;
  const r = parseFloat(el("rate").value) || 0;
  let t = parseInt(el("tenure").value) || 0;
  const type = el("tenure-type").value;
  const months = type === "years" ? t * 12 : t;
  return { p, r, months };
}

function doCalculate() {
  const { p, r, months } = getInputs();
  if (p <= 0 || months <= 0 || isNaN(r) || r < 0) {
    alert("Please enter valid values: positive loan amount and tenure, non-negative interest rate.");
    return;
  }
  const res = calculateEMI(p, r, months);
  renderResults(res, months);
  const schedule = buildAmortization(p, r, months, res.emi);
  renderTable(schedule);
  window.lastSchedule = schedule;
}

// ===== BANK COMPARISON FEATURE =====
const bankRates = [
  { name: "SBI", rate: 8.7 },
  { name: "HDFC", rate: 8.6 },
  { name: "ICICI", rate: 8.75 },
  { name: "AXIS", rate: 8.9 }
];

function updateBankTable() {
  const principal = +el("principal").value || 0;
  let tenure = +el("tenure").value || 0;
  const tenureType = el("tenure-type").value;
  if (tenureType === "years") tenure *= 12;
  
  if (principal <= 0 || tenure <= 0) return;

  const tableBody = document.getElementById("bankTable").querySelector("tbody");
  tableBody.innerHTML = "";

  let customRate = +document.getElementById("customRate").value || 8.5;
  const selectedBank = document.getElementById("bankSelect").value;

  const displayBanks = [...bankRates];
  if (selectedBank === "Custom") {
    displayBanks.push({ name: "Custom", rate: customRate });
  }

  displayBanks.forEach((bank) => {
    const res = calculateEMI(principal, bank.rate, tenure);
    const tr = document.createElement("tr");
    tr.innerHTML = `
      <td>${bank.name}</td>
      <td>${bank.rate}%</td>
      <td>${fmt(res.emi)}</td>
      <td>${fmt(res.totalInterest)}</td>
      <td>${fmt(res.totalPayment)}</td>
    `;
    tableBody.appendChild(tr);
  });
}

// ===== PREPAYMENT SIMULATION FEATURE =====
function simulatePrepayment() {
  const principal = +el("principal").value || 0;
  let tenure = +el("tenure").value || 0;
  const tenureType = el("tenure-type").value;
  if (tenureType === "years") tenure *= 12;
  const rate = +el("rate").value || 0;
  const prepay = +document.getElementById("prepayAmount").value || 0;

  if (principal <= 0 || tenure <= 0 || rate < 0) {
    alert("Please enter valid loan details first.");
    return;
  }

  let bal = principal;
  let n = 0,
    totalInterest = 0;
  const r = rate / 12 / 100;
  
  while (bal > 1 && n < 600) {
    const res = calculateEMI(bal, rate, tenure - n);
    let emi = res.emi;
    let interest = bal * r;
    let principalPaid = emi - interest;
    bal -= principalPaid;
    n++;
    totalInterest += interest;
    if (n % 12 === 0 && prepay > 0) bal -= prepay;
  }
  
  const result = `<strong>Loan repaid in:</strong> ${n} months (${Math.ceil(n/12)} years)<br>
    <strong>Total Interest Paid:</strong> ${fmt(totalInterest)}<br>
    <strong>Savings:</strong> ${fmt(calculateEMI(principal, rate, tenure).totalInterest - totalInterest)}`;
  document.getElementById("prepayResult").innerHTML = result;
}

// Event bindings
window.addEventListener("DOMContentLoaded", () => {
  const calcBtn = el("calcBtn");
  const resetBtn = el("resetBtn");
  const prepayBtn = el("prepayBtn");

  if (calcBtn) calcBtn.addEventListener("click", doCalculate);
  
  if (resetBtn) {
    resetBtn.addEventListener("click", () => {
      el("principal").value = 500000;
      el("rate").value = 7.5;
      el("tenure").value = 20;
      el("tenure-type").value = "years";
      el("emi").textContent = "₹ 0.00";
      el("totalInterest").textContent = "₹ 0.00";
      el("totalPayment").textContent = "₹ 0.00";
      const tbody = el("amortTable").querySelector("tbody");
      tbody.innerHTML = '<tr><td colspan="4" class="muted">No calculation yet – click Calculate EMI</td></tr>';
      document.getElementById("prepayAmount").value = "";
      document.getElementById("prepayResult").innerHTML = "";
      window.lastSchedule = null;
      updateBankTable();
    });
  }

  if (prepayBtn) prepayBtn.addEventListener("click", simulatePrepayment);

  // Bank selector
  document.getElementById("bankSelect").addEventListener("change", function () {
    const customRateInput = document.getElementById("customRate");
    if (this.value === "Custom") {
      customRateInput.style.display = "inline";
    } else {
      customRateInput.style.display = "none";
    }
    updateBankTable();
  });

  document.getElementById("customRate").addEventListener("input", updateBankTable);

  ["principal", "tenure", "tenure-type", "rate"].forEach((id) => {
    el(id).addEventListener("input", updateBankTable);
  });

  // Initial calculation with default values
  doCalculate();
  updateBankTable();
});
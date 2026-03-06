import axios from "axios";
import { useState } from "react";
import { PieChart, Pie, Cell, BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer } from 'recharts';
import './App.css';

const API_BASE = "http://localhost:8000";

function App() {
  const [file, setFile] = useState(null);
  const [result, setResult] = useState(null);
  const [riskResult, setRiskResult] = useState(null);
  const [investResult, setInvestResult] = useState(null);
  const [loading, setLoading] = useState(false);

  // Investment advice form state
  const [investForm, setInvestForm] = useState({
    monthly_income: "",
    total_spend: "",
    savings_amount: "",
  });
  const [investLoading, setInvestLoading] = useState(false);

  const upload = async () => {
    if (!file) return;
    setLoading(true);
    setRiskResult(null);
    try {
      const form = new FormData();
      form.append("file", file);
      let res = await axios.post(`${API_BASE}/upload-data`, form);
      let path = res.data.path;

      // Run full workflow + risk analysis in parallel
      const [workflowRes, riskRes] = await Promise.all([
        axios.post(`${API_BASE}/full-workflow?file_path=${path}`),
        axios.post(`${API_BASE}/risk-analysis?file_path=${path}`),
      ]);

      setResult(workflowRes.data);
      setRiskResult(riskRes.data);
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred while processing the file.");
    } finally {
      setLoading(false);
    }
  };

  const fetchInvestmentAdvice = async () => {
    const { monthly_income, total_spend, savings_amount } = investForm;
    if (!monthly_income || !total_spend || !savings_amount) {
      alert("Please fill in all fields.");
      return;
    }
    setInvestLoading(true);
    try {
      const res = await axios.post(`${API_BASE}/investment-advice`, {
        monthly_income: parseFloat(monthly_income),
        total_spend: parseFloat(total_spend),
        savings_amount: parseFloat(savings_amount),
      });
      setInvestResult(res.data);
    } catch (error) {
      console.error("Error:", error);
      alert("An error occurred while fetching investment advice.");
    } finally {
      setInvestLoading(false);
    }
  };

  const riskLevelColor = (level) => {
    switch (level) {
      case "low": return "#28a745";
      case "medium": return "#ffc107";
      case "high": return "#dc3545";
      default: return "#6c757d";
    }
  };

  return (
    <div className="app">
      <header className="header">
        <h1>Personal Finance Analyzer</h1>
        <h3>One platform for all your financial analysis needs</h3>
        
      </header>
   
      <main className="main">
        {!result && (
  
        <div className="upload-section">
          <div className="file-input-container">
            <input
              type="file"
              id="file-input"
              onChange={e => setFile(e.target.files[0])}
              accept=".csv"
            />
            <label htmlFor="file-input" className="file-label">
              Choose CSV File
            </label>
          </div>
          <button
            onClick={upload}
            disabled={!file || loading}
            className="analyze-btn"
          >
            {loading ? "Analyzing..." : "Analyze"}
          </button>
        </div>
        )}
        {result && (
          <div className="results">
            <h2>Analysis Results</h2>
            <div className="result-cards">
              {result.spending && (
                <div className="card">
                  <h3>Spending Analysis</h3>
                  <div className="spending-summary">
                    <h4>Category Summary:</h4>
                    <ul>
                      {Object.entries(result.spending.summary).map(([category, amount]) => (
                        <li key={category}>{category}: ₹{amount.toFixed(2)}</li>
                      ))}
                    </ul>
                    <div className="spending-total">
                      <h4>Total Spending: ₹{Object.values(result.spending.summary).reduce((a, b) => a + b, 0).toFixed(2)}</h4>
                    </div>
                  </div>
                  <div className="anomalies">
                    <h4>Anomalies Detected:</h4>
                    <p>{result.spending.detailed.filter(item => item.anomaly === -1).length} suspicious transactions found</p>
                  </div>
                  <div className="chart-container">
                    <h4>Spending by Category</h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <PieChart>
                        <Pie
                          data={Object.entries(result.spending.summary).map(([name, value]) => ({ name, value }))}
                          cx="50%"
                          cy="50%"
                          labelLine={false}
                          label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
                          outerRadius={80}
                          fill="#8884d8"
                          dataKey="value"
                        >
                          {Object.entries(result.spending.summary).map((entry, index) => (
                            <Cell key={`cell-${index}`} fill={['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884D8', '#82CA9D'][index % 6]} />
                          ))}
                        </Pie>
                        <Tooltip formatter={(value) => `₹${value.toFixed(2)}`} />
                      </PieChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}
              {result.budget && (
                <div className="card">
                  <h3>Budget Analysis</h3>
                  <div className="prediction">
                    <h4>Next Month Prediction:</h4>
                    <p>₹{result.budget.next_month_prediction?.toFixed(2)}</p>
                  </div>

                  <div className="optimized-budget">
                    <h4>Optimized Budget Allocation:</h4>
                    <ul>
                      {Object.entries(result.budget.optimized_budget).map(([category, amount]) => (
                        <li key={category}>{category}: ₹{amount?.toFixed(2)}</li>
                      ))}
                    </ul>
                  </div>

                  <div className="chart-container">
                    <h4>Budget Allocation by Category</h4>
                    <ResponsiveContainer width="100%" height={300}>
                      <BarChart
                        data={Object.entries(result.budget.optimized_budget)
                          .map(([name, value]) => ({ name, value }))}
                      >
                        <CartesianGrid strokeDasharray="3 3" />
                        <XAxis dataKey="name" />
                        <YAxis />
                        <Tooltip formatter={(value) => `₹${value?.toFixed(2)}`} />
                        <Legend />
                        <Bar dataKey="value" fill="#8884d8" />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                </div>
              )}

              {/* ── Risk Analysis Card ── */}
              {riskResult && (
                <div className={`card risk-card risk-${riskResult.risk_level}`}>
                  <h3>
                    <span className="card-icon">🛡️</span> Risk Analysis
                  </h3>
                  
                  <div className="risk-score-section">
                    <div className="risk-gauge">
                      <div
                        className="risk-gauge-fill"
                        style={{
                          width: `${Math.round(riskResult.risk_score * 100)}%`,
                          background: riskLevelColor(riskResult.risk_level),
                        }}
                      />
                    </div>
                    <div className="risk-score-row">
                      <span className="risk-score-value">
                        {(riskResult.risk_score * 100).toFixed(1)}%
                      </span>
                      <span
                        className="risk-badge"
                        style={{ background: riskLevelColor(riskResult.risk_level) }}
                      >
                        {riskResult.risk_level.toUpperCase()}
                      </span>
                    </div>
                  </div>

                  <div className="risk-alerts">
                    <h4>Alerts</h4>
                    <ul>
                      {riskResult.alerts.map((alert, i) => (
                        <li key={i} className="risk-alert-item">
                          <span className="alert-icon">⚠️</span>
                          {alert}
                        </li>
                      ))}
                    </ul>
                  </div>
                </div>
              )}
              
            </div>

          </div>
        )}

        {/* ── Investment Advice Section ── */}
        
        {result && (<div className="invest-section">
          <h2>
            <span className="card-icon">💰</span> Investment Advisor
          </h2>
          <p className="invest-subtitle">
            Enter your financial details to get personalized investment recommendations.
          </p>

          <div className="invest-form">
            <div className="invest-field">
              <label htmlFor="monthly_income">Monthly Income (₹)</label>
              <input
                id="monthly_income"
                type="number"
                min="0"
                placeholder="e.g. 50000"
                value={investForm.monthly_income}
                onChange={e => setInvestForm({ ...investForm, monthly_income: e.target.value })}
              />
            </div>
            <div className="invest-field">
              <label htmlFor="total_spend">Total Monthly Spend (₹)</label>
              <input
                id="total_spend"
                type="number"
                min="0"
                placeholder="e.g. 35000"
                value={investForm.total_spend}
                onChange={e => setInvestForm({ ...investForm, total_spend: e.target.value })}
              />
            </div>
            <div className="invest-field">
              <label htmlFor="savings_amount">Current Savings (₹)</label>
              <input
                id="savings_amount"
                type="number"
                min="0"
                placeholder="e.g. 100000"
                value={investForm.savings_amount}
                onChange={e => setInvestForm({ ...investForm, savings_amount: e.target.value })}
              />
            </div>
            <button
              className="invest-btn"
              onClick={fetchInvestmentAdvice}
              disabled={investLoading}
            >
              {investLoading ? "Calculating..." : "Get Investment Advice"}
            </button>
          </div>

          {investResult && (
            <div className="invest-results">
              <div className="invest-grid">
                {/* Savings Rate */}
                <div className="invest-metric-card">
                  <h4>Savings Rate</h4>
                  <div className="metric-circle" style={{
                    borderColor: investResult.savings_rate >= 0.2 ? '#28a745' :
                      investResult.savings_rate >= 0.1 ? '#ffc107' : '#dc3545'
                  }}>
                    <span className="metric-value">
                      {(investResult.savings_rate * 100).toFixed(1)}%
                    </span>
                  </div>
                </div>

                {/* Allocation Plan */}
                <div className="invest-plan-card">
                  <h4>Recommended Allocation</h4>
                  <div className="allocation-bars">
                    {Object.entries(investResult.investment_plan)
                      .filter(([key]) => key !== "emergency_fund")
                      .map(([key, val]) => {
                        const pct = parseInt(val) || 0;
                        const colors = {
                          fixed_deposits: '#6c5ce7',
                          mutual_funds: '#00b894',
                          index_funds: '#0984e3',
                        };
                        const labels = {
                          fixed_deposits: 'Fixed Deposits',
                          mutual_funds: 'Mutual Funds',
                          index_funds: 'Index Funds',
                        };
                        return (
                          <div key={key} className="alloc-row">
                            <span className="alloc-label">{labels[key] || key}</span>
                            <div className="alloc-bar-track">
                              <div
                                className="alloc-bar-fill"
                                style={{ width: `${pct}%`, background: colors[key] || '#636e72' }}
                              />
                            </div>
                            <span className="alloc-pct">{val}</span>
                          </div>
                        );
                      })}
                  </div>
                </div>
              </div>

              {/* Emergency Fund & Advice */}
              <div className="invest-advice-row">
                {investResult.investment_plan.emergency_fund && (
                  <div className="invest-info-box emergency-box">
                    <span className="info-icon">🏦</span>
                    <p>{investResult.investment_plan.emergency_fund}</p>
                  </div>
                )}
                <div className="invest-info-box advice-box">
                  <span className="info-icon">💡</span>
                  <p>{investResult.advice}</p>
                </div>
              </div>
            </div>
          )}
          
        </div>)}
      </main>
    </div>
  );
}

export default App;

import React, { useState } from "react";
import {
  FileSpreadsheet,
  Download,
  CalendarDays,
} from "lucide-react";

import API from "../../services/api";
import "./Reports.css";

function Reports() {
  const currentDate = new Date();

  const [month, setMonth] = useState(
    String(currentDate.getMonth() + 1)
  );

  const [year, setYear] = useState(
    String(currentDate.getFullYear())
  );

  const [reportType, setReportType] = useState("all");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const months = [
    "January", "February", "March", "April",
    "May", "June", "July", "August",
    "September", "October", "November", "December",
  ];

  const handleExport = async () => {
    try {
      setLoading(true);
      setMessage("");
      setError("");

      const token = localStorage.getItem("spendwiseToken");

      if (!token) {
        setError("Please log in to export your reports.");
        return;
      }

      const params =
        reportType === "monthly"
          ? { month, year }
          : {};

      const response = await API.get("/reports/export", {
        params,
        responseType: "blob",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      const blob = new Blob(
        ["\uFEFF", response.data],
        { type: "text/csv;charset=utf-8;" }
      );

      const url = window.URL.createObjectURL(blob);
      const link = document.createElement("a");

      link.href = url;

      link.download =
        reportType === "monthly"
          ? `tallyteal-${year}-${month.padStart(2, "0")}.csv`
          : "tallyteal-transactions.csv";

      document.body.appendChild(link);
      link.click();
      link.remove();

      window.URL.revokeObjectURL(url);

      setMessage(
        "Your TallyTeal CSV report has been downloaded successfully!"
      );
    } catch (err) {
      setError("Unable to export report. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="reports-container">

      {/* Header */}
      <div className="reports-header">
        <div>
          <h1>Financial Reports</h1>
          <p>
            Download and manage your financial records with TallyTeal.
          </p>
        </div>

        <div className="reports-header-icon">
          <FileSpreadsheet size={30} />
        </div>
      </div>

      {/* Success and Error Messages */}
      {message && (
        <div className="reports-success">{message}</div>
      )}

      {error && (
        <div className="reports-error">{error}</div>
      )}

      {/* Export Section */}
      <section className="report-export-card">

        <div className="report-card-heading">
          <FileSpreadsheet size={24} />

          <div>
            <h2>Export Transactions</h2>
            <p>
              Download your transactions as an Excel-compatible CSV file.
            </p>
          </div>
        </div>

        <div className="report-form-group">
          <label>Report Period</label>

          <select
            value={reportType}
            onChange={(e) => setReportType(e.target.value)}
          >
            <option value="all">All Transactions</option>
            <option value="monthly">Monthly Report</option>
          </select>
        </div>

        {reportType === "monthly" && (
          <div className="report-date-selection">

            <div className="report-form-group">
              <label>Month</label>

              <select
                value={month}
                onChange={(e) => setMonth(e.target.value)}
              >
                {months.map((name, index) => (
                  <option key={name} value={index + 1}>
                    {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="report-form-group">
              <label>Year</label>

              <input
                type="number"
                min="2000"
                max="2100"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </div>

          </div>
        )}

        <button
          className="report-download-btn"
          onClick={handleExport}
          disabled={loading}
        >
          <Download size={18} />
          {loading ? "Generating Report..." : "Download CSV Report"}
        </button>

      </section>

      {/* Information Cards */}
      <section className="report-info-grid">

        <div className="report-info-card">
          <div className="report-info-icon">
            <CalendarDays size={23} />
          </div>

          <h3>Monthly Reports</h3>

          <p>
            Select a month and year to export only those transactions.
          </p>
        </div>

        <div className="report-info-card">
          <div className="report-info-icon">
            <FileSpreadsheet size={23} />
          </div>

          <h3>Excel Compatible</h3>

          <p>
            Open your downloaded CSV file using Microsoft Excel
            or other spreadsheet applications.
          </p>
        </div>

      </section>

    </div>
  );
}

export default Reports;

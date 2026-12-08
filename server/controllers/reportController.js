
const Transaction = require("../models/Transaction");

// ===================================
// EXPORT TRANSACTIONS AS CSV
// ===================================
const exportTransactionsCSV = async (req, res) => {
  try {
    const { month, year } = req.query;

    const filter = {
      user: req.user._id,
    };

    // Filter by month and year when provided
    if (month !== undefined || year !== undefined) {
      const selectedMonth = Number(month);
      const selectedYear = Number(year);

      if (
        !Number.isInteger(selectedMonth) ||
        selectedMonth < 1 ||
        selectedMonth > 12 ||
        !Number.isInteger(selectedYear) ||
        selectedYear < 2000
      ) {
        return res.status(400).json({
          message: "Please provide a valid month and year",
        });
      }

      filter.date = {
        $gte: new Date(selectedYear, selectedMonth - 1, 1),
        $lt: new Date(selectedYear, selectedMonth, 1),
      };
    }

    const transactions = await Transaction.find(filter).sort({
      date: -1,
    });

    // CSV headers
    const csvRows = [
      [
        "Date",
        "Type",
        "Category",
        "Description",
        "Amount",
        "Payment Method",
      ],
    ];

    // Escape CSV values safely
    const escapeCSV = (value) => {
      let text = String(value ?? "");

      // Prevent spreadsheet formula injection
      if (/^[\s]*[=+\-@]/.test(text)) {
        text = "'" + text;
      }

      return `"${text.replace(/"/g, '""')}"`;
    };

    // Add transaction rows
    transactions.forEach((transaction) => {
      csvRows.push([
        new Date(transaction.date).toLocaleDateString("en-IN"),
        transaction.type,
        transaction.category,
        transaction.description,
        transaction.amount,
        transaction.paymentMethod,
      ]);
    });

    const csvContent = csvRows
      .map((row) => row.map(escapeCSV).join(","))
      .join("\r\n");

    const fileName = "spendwise-transactions.csv";

    res.setHeader("Content-Type", "text/csv; charset=utf-8");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${fileName}"`
    );

    return res.status(200).send("\uFEFF" + csvContent);
  } catch (error) {
    console.error("CSV export error:", error.message);

    return res.status(500).json({
      message: "Server error while exporting transactions",
    });
  }
};

module.exports = {
  exportTransactionsCSV,
};

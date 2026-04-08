const express = require("express");
const cors = require("cors");

const app = express();
app.use(cors());
app.use(express.json());

app.post("/analyze", (req, res) => {
  const { hemoglobin, glucose, cholesterol } = req.body;

  const result = {};

  if (hemoglobin) {
    result.hemoglobin = hemoglobin < 12
      ? { status: "Low", msg: "Low hemoglobin may cause fatigue." }
      : { status: "Normal", msg: "Hemoglobin is normal." };
  }

  if (glucose) {
    result.glucose = glucose > 140
      ? { status: "High", msg: "High glucose may indicate diabetes risk." }
      : { status: "Normal", msg: "Glucose is normal." };
  }

  if (cholesterol) {
    result.cholesterol = cholesterol > 200
      ? { status: "High", msg: "High cholesterol increases heart risk." }
      : { status: "Normal", msg: "Cholesterol is normal." };
  }

  res.json(result);
});

app.listen(3000, () => {
  console.log("Server running on port 3000");
});
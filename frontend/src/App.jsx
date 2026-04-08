import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  Legend
} from "recharts";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";

// UI
const Card = ({ children }) => (
  <div className="bg-white/5 backdrop-blur-xl p-4 rounded-2xl border border-cyan-400/20 mb-4">
    {children}
  </div>
);

const Input = (props) => (
  <input
    {...props}
    className="w-full p-2 rounded-lg bg-black/50 border border-cyan-500 outline-none mb-2"
  />
);

const Button = ({ children, onClick }) => (
  <button
    onClick={onClick}
    className="bg-cyan-500 hover:bg-cyan-400 px-4 py-2 rounded-xl mt-2"
  >
    {children}
  </button>
);

export default function MedicalApp() {
  const chartRef = useRef();

  const [age, setAge] = useState("");
  const [hemoglobin, setHemoglobin] = useState("");
  const [glucose, setGlucose] = useState("");
  const [cholesterol, setCholesterol] = useState("");
  const [symptom, setSymptom] = useState("");

  const [history, setHistory] = useState([]);

  const [chat, setChat] = useState([]);
  const [userInput, setUserInput] = useState("");

  // Cursor effects
  useEffect(() => {
    const dot = document.createElement("div");
    dot.className = "cursor-dot";
    const ring = document.createElement("div");
    ring.className = "cursor-ring";

    document.body.appendChild(dot);
    document.body.appendChild(ring);

    const move = (e) => {
      dot.style.left = e.clientX + "px";
      dot.style.top = e.clientY + "px";
      ring.style.left = e.clientX + "px";
      ring.style.top = e.clientY + "px";
    };

    document.addEventListener("mousemove", move);

    return () => {
      document.removeEventListener("mousemove", move);
      dot.remove();
      ring.remove();
    };
  }, []);

  // Save graph history
  useEffect(() => {
    if (hemoglobin && glucose && cholesterol) {
      setHistory((prev) => [
        ...prev.slice(-6),
        {
          time: new Date().toLocaleTimeString(),
          hemoglobin: Number(hemoglobin),
          glucose: Number(glucose),
          cholesterol: Number(cholesterol)
        }
      ]);
    }
  }, [hemoglobin, glucose, cholesterol]);

  // Health calculation
  const calculateHealthScore = () => {
    let score = 100;
    let risks = [];

    const a = Number(age);
    const h = Number(hemoglobin);
    const g = Number(glucose);
    const c = Number(cholesterol);

    if (!a || !h || !g || !c)
      return { score: 0, risks: [], level: "N/A", normals: {} };

    const normalGlucose = a < 18 ? 140 : 100;
    const normalCholesterol = a < 20 ? 170 : 200;

    if (h < 12) {
      score -= 20;
      risks.push("Low Hemoglobin");
    }
    if (g > normalGlucose) {
      score -= 30;
      risks.push("High Glucose");
    }
    if (c > normalCholesterol) {
      score -= 25;
      risks.push("High Cholesterol");
    }

    let level =
      score < 40 ? "High Risk" : score < 70 ? "Moderate Risk" : "Low Risk";

    return {
      score,
      risks,
      level,
      normals: { glucose: normalGlucose, cholesterol: normalCholesterol }
    };
  };

  // Medicine suggestions
  const suggestions = {
    fever: [{ name: "Paracetamol", use: "Fever", duration: "2–3 days" }],
    headache: [{ name: "Ibuprofen", use: "Pain relief", duration: "1–2 days" }]
  };

  const getSuggestions = () =>
    suggestions[symptom.toLowerCase()] || [];

  // AI Chat
  const handleChat = () => {
    if (!userInput) return;

    let reply = "";
    const q = userInput.toLowerCase();
    const { level, risks } = calculateHealthScore();

    if (q.includes("hemoglobin")) {
      reply =
        "Hemoglobin carries oxygen in your blood. Low levels can cause fatigue.";
    } else if (q.includes("glucose")) {
      reply =
        "Glucose is blood sugar. High levels may indicate diabetes risk.";
    } else if (q.includes("cholesterol")) {
      reply =
        "Cholesterol is a fat. High levels increase heart disease risk.";
    } else if (q.includes("serious")) {
      reply = `Your condition is ${level}.`;
    } else {
      reply = `Risk Level: ${level}. ${
        risks.length ? risks.join(", ") : "No major issues."
      }`;
    }

    setChat([...chat, { user: userInput, bot: reply }]);
    setUserInput("");
  };

  // PDF REPORT
  const downloadReport = async () => {
    const doc = new jsPDF();
    const { score, risks, level, normals } = calculateHealthScore();

    let y = 20;

    doc.setFontSize(18);
    doc.text("AI MEDICAL REPORT", 20, y);

    y += 10;
    doc.setFontSize(10);
    doc.text(`Generated: ${new Date().toLocaleString()}`, 20, y);

    y += 10;
    doc.text(`Age: ${age}`, 20, y);
    doc.text(`Symptoms: ${symptom || "None"}`, 20, y + 6);

    y += 15;
    doc.text(`Hemoglobin: ${hemoglobin}`, 20, y);
    doc.text(`Glucose: ${glucose} (≤ ${normals.glucose})`, 20, y + 6);
    doc.text(`Cholesterol: ${cholesterol} (≤ ${normals.cholesterol})`, 20, y + 12);

    y += 20;
    doc.text(`Score: ${score}`, 20, y);
    doc.text(`Risk: ${level}`, 20, y + 6);

    y += 15;
    doc.text("Risks:", 20, y);
    risks.forEach((r, i) => {
      doc.text(`- ${r}`, 25, y + 6 + i * 6);
    });

    y += 30;
    doc.text("Advice:", 20, y);
    doc.text("- Eat healthy", 25, y + 6);
    doc.text("- Exercise", 25, y + 12);
    doc.text("- Stay hydrated", 25, y + 18);

    const meds = getSuggestions();
    if (meds.length) {
      y += 30;
      doc.text("Medicines:", 20, y);
      meds.forEach((m, i) => {
        doc.text(
          `${m.name} - ${m.use} (${m.duration})`,
          25,
          y + 6 + i * 6
        );
      });
    }

    try {
      const canvas = await html2canvas(chartRef.current);
      const img = canvas.toDataURL("image/png");

      doc.addPage();
      doc.text("Health Graph", 20, 20);
      doc.addImage(img, "PNG", 10, 30, 180, 100);
    } catch (e) {
      console.log(e);
    }

    doc.save("Medical_Report.pdf");
  };

  return (
    <div className="min-h-screen bg-black text-white p-6 cursor-none">
      <style>{`
        .cursor-dot {position:fixed;width:6px;height:6px;background:cyan;border-radius:50%;}
        .cursor-ring {position:fixed;width:30px;height:30px;border:2px solid cyan;border-radius:50%;}
      `}</style>

      <motion.h1 className="text-4xl text-center text-cyan-400 mb-6">
        AI Medical Dashboard
      </motion.h1>

      <Card>
        <Input placeholder="Age" onChange={(e) => setAge(e.target.value)} />
        <Input placeholder="Hemoglobin" onChange={(e) => setHemoglobin(e.target.value)} />
        <Input placeholder="Glucose" onChange={(e) => setGlucose(e.target.value)} />
        <Input placeholder="Cholesterol" onChange={(e) => setCholesterol(e.target.value)} />
        <Input placeholder="Symptom" onChange={(e) => setSymptom(e.target.value)} />
      </Card>

      {/* GRAPH */}
      <div ref={chartRef}>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={history}>
            <XAxis dataKey="time" />
            <YAxis />
            <Tooltip />
            <Legend />
            <Line dataKey="hemoglobin" stroke="#22d3ee" />
            <Line dataKey="glucose" stroke="#facc15" />
            <Line dataKey="cholesterol" stroke="#f87171" />
          </LineChart>
        </ResponsiveContainer>
      </div>

      {/* AI CHAT */}
      <Card>
        <h2>AI Doctor</h2>
        {chat.map((c, i) => (
          <div key={i}>
            <p>You: {c.user}</p>
            <p>AI: {c.bot}</p>
          </div>
        ))}
        <Input
          placeholder="Ask something..."
          value={userInput}
          onChange={(e) => setUserInput(e.target.value)}
        />
        <Button onClick={handleChat}>Ask</Button>
      </Card>

      {/* REPORT */}
      <Button onClick={downloadReport}>Download Full Report</Button>
    </div>
  );
}
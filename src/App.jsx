import { useMemo, useState } from "react";
import * as XLSX from "xlsx";
import {
	AreaChart,
	Area,
	XAxis,
	YAxis,
	Tooltip,
	ResponsiveContainer,
	CartesianGrid,
	PieChart,
	Pie,
	Cell,
	BarChart,
	Bar,
	Legend,
} from "recharts";
import { DollarSign, ArrowUpRight, ArrowDownRight, PlusCircle } from "lucide-react";

function StatCard({ title, value, subtitle, icon, tone = "emerald" }) {
	const toneClass = tone === "red" ? "text-red-400" : "text-emerald-400";
	return (
		<div className="rounded-xl border border-slate-800 bg-slate-900/60 p-5 shadow-sm">
			<div className="flex items-start justify-between gap-4">
				<div>
					<div className="text-sm text-slate-400">{title}</div>
					<div className={`mt-1 text-2xl font-bold ${toneClass}`}>{value}</div>
					{subtitle && <div className="text-sm text-slate-500 mt-1">{subtitle}</div>}
				</div>
				<div className="text-slate-300 p-2 bg-slate-800 rounded-lg">
					{icon}
				</div>
			</div>
		</div>
	);
}

function FundsTable({ items }) {
	return (
		<div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4 shadow-sm">
			<h3 className="text-lg font-semibold mb-3">קופות גמל ופנסיה</h3>
			<div className="overflow-x-auto">
				<table className="min-w-full text-left" dir="rtl">
					<thead>
						<tr className="text-sm text-slate-400">
							<th className="py-2 pr-4">עדכון אחרון</th>
							<th className="py-2 pr-4">ערך נוכחי</th>
							<th className="py-2 pr-4">שם</th>
						</tr>
					</thead>
					<tbody>
						{items.map((it) => (
							<tr key={it.id} className="border-t border-slate-800">
								<td className="py-3 pr-4 text-slate-400 text-sm">{it.updated}</td>
								<td className="py-3 pr-4 font-medium">{it.value}</td>
								<td className="py-3 pr-4">{it.name}</td>
							</tr>
						))}
					</tbody>
				</table>
			</div>
		</div>
	);
}

function Modal({ open, onClose, onSubmit }) {
	const [desc, setDesc] = useState("");
	const [amount, setAmount] = useState("");

	if (!open) return null;
	return (
		<div className="fixed inset-0 z-50 flex items-center justify-center">
			<div className="absolute inset-0 bg-black/60" onClick={onClose} />
			<div className="relative z-10 w-full max-w-md rounded-xl bg-slate-900/80 border border-slate-800 p-6">
				<h3 className="text-lg font-semibold mb-4">הוספת הוצאה</h3>
				<label className="block text-sm text-slate-400 mb-1">תיאור</label>
				<input
					className="w-full mb-3 rounded-md bg-slate-800 border border-slate-700 px-3 py-2 text-slate-100"
					value={desc}
					onChange={(e) => setDesc(e.target.value)}
				/>
				<label className="block text-sm text-slate-400 mb-1">סכום (מספר חיובי)</label>
				<input
					className="w-full mb-4 rounded-md bg-slate-800 border border-slate-700 px-3 py-2 text-slate-100"
					value={amount}
					onChange={(e) => setAmount(e.target.value)}
					type="number"
					min="0"
				/>
				<div className="flex justify-end gap-2">
					<button onClick={onClose} className="px-4 py-2 rounded bg-slate-800 text-slate-300">Cancel</button>
					<button
						onClick={() => {
							const num = parseFloat(amount);
							if (!desc || !num || num <= 0) return alert("Enter valid description and amount");
							onSubmit({ desc, amount: -Math.abs(num), date: new Date().toISOString().slice(0,10) });
							setDesc("");
							setAmount("");
						}}
						className="px-4 py-2 rounded bg-emerald-500 text-white"
					>
						Add
					</button>
				</div>
			</div>
		</div>
	);
}

export default function App() {
	const [funds, setFunds] = useState([
		{ id: 1, name: "Kupat Gemel A", value: "₪123,456", updated: "2026-02-01" },
		{ id: 2, name: "Pension B", value: "₪98,765", updated: "2026-01-15" },
	]);

	const [expenses, setExpenses] = useState([
		{ id: 1, desc: "Groceries", amount: -120, date: "2026-02-10" },
		{ id: 2, desc: "Utilities", amount: -250, date: "2026-02-08" },
		{ id: 3, desc: "Coffee", amount: -15, date: "2026-02-11" },
	]);

	const [modalOpen, setModalOpen] = useState(false);
	const [tab, setTab] = useState("monthly");
	const [goals, setGoals] = useState([
		{ id: 1, name: "Vacation Thailand", target: 20000 },
	]);

	const [uploadError, setUploadError] = useState(null);
	const [apiKey, setApiKey] = useState("");
	const [provider, setProvider] = useState('openai');
	const [aiResult, setAiResult] = useState(null);
	const [isAnalyzing, setIsAnalyzing] = useState(false);

	const totalIncome = 5000;
	const totalExpenses = Math.abs(expenses.reduce((s, e) => s + e.amount, 0));
	const balance = totalIncome - totalExpenses;

	// Prepare last 7 days expense trend
	const expenseTrend = useMemo(() => {
		const today = new Date();
		const labels = Array.from({ length: 7 }).map((_, i) => {
			const d = new Date(today);
			d.setDate(today.getDate() - (6 - i));
			return d.toISOString().slice(0,10);
		});
		const amounts = labels.map((label) => {
			return Math.abs(expenses.filter(e => e.date === label).reduce((s, e) => s + e.amount, 0));
		});
		return labels.map((d, i) => ({ date: d, amount: amounts[i] }));
	}, [expenses]);

	// Categorize expenses into sub-categories
	function categorizeExpense(desc = "", amount = 0) {
		const s = (desc || "").toLowerCase();
		// Restaurants
		const luxuryKeywords = ["steak", "sushi", "fine", "restaurant", "gastropub", "bar"];
		const cheapKeywords = ["shawarma", "fast", "snack", "cheap", "kiosk"];
		const heverKeywords = ["hever", "חבר"];
		if (luxuryKeywords.some(k => s.includes(k))) return "Restaurants: Luxury";
		if (heverKeywords.some(k => s.includes(k))) return "Restaurants: Hever";
		if (cheapKeywords.some(k => s.includes(k))) return "Restaurants: Cheap";

		// Supermarkets
		const osherKeywords = ["osher", "osh" , "אושר", "shufersal", "shufersal", "am:pm", "super"];
		const expensiveMarket = ["market", "premium", "yishai"];
		if (osherKeywords.some(k => s.includes(k))) return "Supermarkets: Budget";
		if (expensiveMarket.some(k => s.includes(k))) return "Supermarkets: Expensive";

		// default
		if (s.includes("uber") || s.includes("taxi")) return "Transport";
		if (amount < -1000) return "Large Expense";
		return "Other";
	}

	// Map expenses into categories and sums
	const categorySums = useMemo(() => {
		const map = {};
		for (const e of expenses) {
			const cat = categorizeExpense(e.desc, e.amount);
			map[cat] = (map[cat] || 0) + Math.abs(e.amount);
		}
		return Object.entries(map).map(([name, value]) => ({ name, value }));
	}, [expenses]);

	// AI Insights: compare to mock averages
	const insights = useMemo(() => {
		const averages = {
			"Restaurants": 800, // per month
			"Supermarkets": 1500,
			"Transport": 300,
			"Other": 400,
		};
		const sums = {};
		for (const e of expenses) {
			const top = categorizeExpense(e.desc, e.amount).split(":")[0];
			sums[top] = (sums[top] || 0) + Math.abs(e.amount);
		}
		const notes = [];
		for (const k of Object.keys(averages)) {
			const spent = sums[k] || 0;
			const avg = averages[k];
			if (spent > avg * 1.3) notes.push(`You spent ${Math.round(((spent/avg)-1)*100)}% more on ${k} than the average.`);
			else if (spent < avg * 0.7) notes.push(`You spent ${Math.round((1-(spent/avg))*100)}% less on ${k} than the average.`);
		}
		if (notes.length === 0) notes.push("No notable deviations compared to averages.");
		return notes;
	}, [expenses]);

	function handleFileUpload(e) {
		const f = e.target.files && e.target.files[0];
		if (!f) return;
		setUploadError(null);
		const reader = new FileReader();
		reader.onload = (evt) => {
			try {
				const data = evt.target.result;
				const wb = XLSX.read(data, { type: 'binary' });
				const ws = wb.Sheets[wb.SheetNames[0]];
				const rows = XLSX.utils.sheet_to_json(ws, { raw: false });
				const parsed = rows.map((r) => {
					// Try to find common fields
					const desc = r.Description || r.DESCRIPTION || r['תיאור'] || r.Memo || r.Note || Object.values(r)[1] || '';
					const date = (r.Date || r.DATE || r['תאריך'] || Object.values(r)[0] || '').toString().slice(0,10);
					let amt = r.Amount || r.AMT || r.Value || r['סכום'] || r.Amount || Object.values(r).find(v => typeof v === 'number' || /^-?\d/.test(String(v))) || 0;
					amt = parseFloat(String(amt).toString().replace(/,/g, ''));
					if (isNaN(amt)) amt = 0;
					return { id: Date.now() + Math.random(), desc: String(desc), amount: amt, date: date || new Date().toISOString().slice(0,10) };
				});
				// Add parsed entries to state
				setExpenses(s => [...parsed, ...s]);
			} catch (err) {
				setUploadError('Could not parse file');
			}
		};
		reader.readAsBinaryString(f);
	}

	function handleAddExpense(item) {
		const newExp = { id: Date.now(), desc: item.desc, amount: item.amount, date: item.date };
		setExpenses(s => [newExp, ...s]);
		setModalOpen(false);
	}

	function formatExpensesForPrompt() {
		return expenses.slice(0, 50).map(e => ({ date: e.date, desc: e.desc, amount: Math.abs(e.amount) })).map(x => `${x.date} — ${x.desc}: ₪${x.amount}`).join('\n');
	}

	async function analyzeExpensesWithAI() {
		if (!apiKey) return alert('Please enter your API key in the header first.');
		setIsAnalyzing(true);
		setAiResult(null);
		try {
			const prompt = `Summarize the following recent expenses and highlight any unusual items or saving opportunities. Provide a short actionable summary and 3 suggestions.\n\n${formatExpensesForPrompt()}`;

			if (provider === 'gemini') {
				// Google Generative Language API (Text Bison) using API key
				const url = `https://generativelanguage.googleapis.com/v1beta2/models/text-bison-001:generate?key=${encodeURIComponent(apiKey)}`;
				const r = await fetch(url, {
					method: 'POST',
					headers: { 'Content-Type': 'application/json' },
					body: JSON.stringify({
						prompt: { text: prompt },
						temperature: 0.6,
						maxOutputTokens: 500,
					})
				});

				if (!r.ok) {
					const t = await r.text();
					throw new Error(`Gemini API error: ${r.status} ${t}`);
				}

				const data = await r.json();
				const msg = data?.candidates?.[0]?.content || data?.outputs?.[0]?.content || data?.candidates?.[0]?.output || JSON.stringify(data);
				setAiResult(msg);
				speakText(msg);
			} else {
				// default: OpenAI-compatible chat completions
				const res = await fetch('https://api.openai.com/v1/chat/completions', {
					method: 'POST',
					headers: {
						'Content-Type': 'application/json',
						'Authorization': `Bearer ${apiKey}`,
					},
					body: JSON.stringify({
						model: 'gpt-4o-mini',
						messages: [
							{ role: 'system', content: 'You are a helpful financial assistant.' },
							{ role: 'user', content: prompt }
						],
						max_tokens: 400,
						temperature: 0.6,
					})
				});

				if (!res.ok) {
					const t = await res.text();
					throw new Error(`API error: ${res.status} ${t}`);
				}

				const data = await res.json();
				const msg = data?.choices?.[0]?.message?.content || JSON.stringify(data);
				setAiResult(msg);
				speakText(msg);
			}
		} catch (err) {
			console.error(err);
			alert('AI analysis failed: ' + (err.message || err));
		} finally {
			setIsAnalyzing(false);
		}
	}

	function speakText(text) {
		if (!text) return;
		if ('speechSynthesis' in window) {
			const u = new SpeechSynthesisUtterance(text);
			window.speechSynthesis.cancel();
			window.speechSynthesis.speak(u);
		}
	}

	return (
		<div className="min-h-screen bg-slate-950 p-6 text-slate-100">
			<div className="max-w-7xl mx-auto">
				<header className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-6">
					<div>
						<h1 className="text-3xl font-bold">Personal Finance Dashboard</h1>
						<p className="text-slate-400">Overview of balances, funds and expense trends</p>
					</div>
					<div className="flex items-center gap-3">
						<button
							onClick={() => setModalOpen(true)}
							className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500"
						>
							<PlusCircle size={18} /> Quick Add
						</button>
						<div className="ml-2 flex items-center gap-2">
							<select value={provider} onChange={(e) => setProvider(e.target.value)} className="px-2 py-2 rounded bg-slate-800 border border-slate-700 text-sm text-slate-200">
								<option value="openai">OpenAI</option>
								<option value="gemini">Gemini (Google)</option>
							</select>
							<input
								placeholder="Enter API key"
								value={apiKey}
								onChange={(e) => setApiKey(e.target.value)}
								className="px-3 py-2 rounded-xl bg-slate-800 border border-slate-700 text-sm text-slate-200 w-64"
							/>
							<button
								onClick={analyzeExpensesWithAI}
								disabled={isAnalyzing}
								className="px-3 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-500 text-sm"
							>
								{isAnalyzing ? 'Analyzing…' : 'Analyze with AI'}
							</button>
						</div>
					</div>
				</header>

				<section className="flex items-center gap-4 mb-4">
					<div className="tabs inline-flex rounded bg-slate-900/60 border border-slate-800 p-1">
						<button onClick={() => setTab('monthly')} className={`px-4 py-2 rounded ${tab==='monthly' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}>Monthly Pulse</button>
						<button onClick={() => setTab('fortress')} className={`px-4 py-2 rounded ${tab==='fortress' ? 'bg-slate-800 text-white' : 'text-slate-400'}`}>The Fortress</button>
					</div>

					<div className="ml-auto">
						<label className="inline-flex items-center gap-2 px-3 py-2 bg-slate-800 rounded-xl cursor-pointer">
							Upload Bank File
							<input type="file" accept=".xlsx,.xls,.csv" onChange={handleFileUpload} className="hidden" />
						</label>
						{uploadError && <div className="text-red-400 mt-1">{uploadError}</div>}
					</div>
				</section>

				{tab === 'monthly' ? (
					<>
						<section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-6">
					<StatCard
						title="Balance"
						value={`₪${balance.toLocaleString()}`}
						subtitle={`Income: ₪${totalIncome.toLocaleString()} • Expenses: ₪${totalExpenses.toLocaleString()}`}
						icon={<DollarSign />}
						color="emerald"
					/>
					<StatCard
						title="Income"
						value={`₪${totalIncome.toLocaleString()}`}
						icon={<ArrowUpRight />}
						color="emerald"
					/>
					<StatCard
						title="Expenses"
						value={`₪${totalExpenses.toLocaleString()}`}
						icon={<ArrowDownRight />}
						color="red"
					/>
				</section>

						<section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
							<div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
								<h3 className="text-lg font-semibold mb-3">Expense Trend (last 7 days)</h3>
								<div style={{ height: 220 }}>
									<ResponsiveContainer width="100%" height="100%">
										<AreaChart data={expenseTrend} margin={{ top: 10, right: 30, left: 0, bottom: 0 }}>
											<CartesianGrid strokeDasharray="3 3" stroke="#1f2937" />
											<XAxis dataKey="date" tick={{ fill: '#9CA3AF' }} />
											<YAxis tick={{ fill: '#9CA3AF' }} />
											<Tooltip />
											<Area type="monotone" dataKey="amount" stroke="#fb7185" fillOpacity={0.2} fill="#fb7185" />
										</AreaChart>
									</ResponsiveContainer>
								</div>
							</div>

							<FundsTable items={funds} />
						</section>

						<section className="grid grid-cols-1 lg:grid-cols-3 gap-6">
							<div className="lg:col-span-2 rounded-xl border border-slate-800 bg-slate-900/60 p-4">
								<h3 className="text-lg font-semibold mb-3">Category Breakdown</h3>
								<ResponsiveContainer width="100%" height={240}>
									<PieChart>
										<Pie data={categorySums} dataKey="value" nameKey="name" cx="50%" cy="50%" outerRadius={80} fill="#8884d8">
											{categorySums.map((entry, index) => (
												<Cell key={`cell-${index}`} fill={["#60A5FA","#F97316","#FB7185","#34D399","#A78BFA"][index % 5]} />
											))}
										</Pie>
										<Legend />
									</PieChart>
								</ResponsiveContainer>
							</div>

							<div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
								<h3 className="text-lg font-semibold mb-3">AI Insights</h3>
								{aiResult ? (
									<div className="text-sm text-slate-200 space-y-3">
										<pre className="whitespace-pre-wrap text-sm text-slate-300">{aiResult}</pre>
										<div className="flex gap-2">
											<button onClick={() => speakText(aiResult)} className="px-3 py-1 rounded bg-slate-800 text-slate-200 text-sm">🔊 Replay</button>
											<button onClick={() => { setAiResult(null); }} className="px-3 py-1 rounded bg-red-700 text-white text-sm">Clear</button>
										</div>
									</div>
								) : (
									<ul className="text-sm text-slate-300 space-y-2">
										{insights.map((n, i) => (
											<li key={i}>{n}</li>
										))}
									</ul>
								)}
							</div>
						</section>
					</>
				) : (
					// Fortress tab
					<section className="space-y-6">
						<div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
							<h3 className="text-lg font-semibold mb-3">Long-term Goals</h3>
							<div className="space-y-3">
								{goals.map(g => {
									const progress = Math.min(100, Math.round((Math.max(balance,0) / g.target) * 100));
									return (
										<div key={g.id}>
											<div className="flex justify-between mb-1"><div>{g.name}</div><div>₪{g.target.toLocaleString()}</div></div>
											<div className="w-full bg-slate-800 rounded-full h-3 overflow-hidden">
												<div className="h-3 bg-emerald-500" style={{ width: `${progress}%` }} />
											</div>
										</div>
									);
								})}
							</div>
						</div>

						<FundsTable items={funds} />
					</section>
				)}

				<section className="mt-6">
					<div className="rounded-xl border border-slate-800 bg-slate-900/60 p-4">
						<h3 className="text-lg font-semibold mb-3">Recent Expenses</h3>
						<ul className="space-y-2">
							{expenses.map(e => (
								<li key={e.id} className="flex items-center justify-between border-b border-slate-800/50 py-2">
									<div>
										<div className="font-medium">{e.desc}</div>
										<div className="text-sm text-slate-400">{e.date}</div>
									</div>
									<div className="text-red-400 font-semibold">₪{Math.abs(e.amount)}</div>
								</li>
							))}
						</ul>
					</div>
				</section>
			</div>

			<Modal open={modalOpen} onClose={() => setModalOpen(false)} onSubmit={handleAddExpense} />
		</div>
	);
}

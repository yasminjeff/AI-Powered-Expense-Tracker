import { useState, useEffect } from 'react'
import { supabase } from './supabaseClient'
import { BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, Cell } from 'recharts'

const CATEGORIES = ['Food', 'Transport', 'Entertainment', 'Shopping', 'Health', 'Other']
const COLORS = {
  Food: '#a78bfa', Transport: '#60a5fa', Entertainment: '#f472b6',
  Shopping: '#34d399', Health: '#fb923c', Other: '#94a3b8'
}

export default function App() {
  const [form, setForm] = useState({
    amount: '', category: 'Food', note: '',
    date: new Date().toISOString().split('T')[0]
  })
  const [expenses, setExpenses] = useState([])
  const [loading, setLoading] = useState(false)
  const [success, setSuccess] = useState(false)
  const [insight, setInsight] = useState('')
  const [analyzing, setAnalyzing] = useState(false)

  useEffect(() => { fetchExpenses() }, [])

  const fetchExpenses = async () => {
    const { data } = await supabase
      .from('expenses')
      .select('*')
      .order('date', { ascending: false })
    if (data) setExpenses(data)
  }

  const handleSubmit = async () => {
    if (!form.amount) return
    setLoading(true)
    const { error } = await supabase
      .from('expenses')
      .insert([{ ...form, amount: parseFloat(form.amount) }])
    setLoading(false)
    if (!error) {
      setSuccess(true)
      setForm({ amount: '', category: 'Food', note: '', date: new Date().toISOString().split('T')[0] })
      setTimeout(() => setSuccess(false), 3000)
      fetchExpenses()
    }
  }

  const handleDelete = async (id) => {
    await supabase.from('expenses').delete().eq('id', id)
    fetchExpenses()
  }

  const analyzeExpenses = async () => {
    setAnalyzing(true)
    setInsight('')
    try {
      const res = await fetch('http://localhost:3001/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ expenses })
      })
      const data = await res.json()
      setInsight(data.insight || data.error)
    } catch {
      setInsight('Could not connect to AI. Make sure backend is running.')
    }
    setAnalyzing(false)
  }

  const chartData = CATEGORIES.map(cat => ({
    name: cat,
    total: expenses.filter(e => e.category === cat).reduce((sum, e) => sum + e.amount, 0)
  })).filter(d => d.total > 0)

  const totalSpent = expenses.reduce((sum, e) => sum + e.amount, 0)

  return (
    <div className="min-h-screen bg-gray-50 p-4">
      <div className="max-w-2xl mx-auto space-y-6">

        <div className="text-center pt-6">
          <h1 className="text-2xl font-semibold text-gray-800">💸 Expense Tracker</h1>
          <p className="text-gray-400 text-sm mt-1">Track your spending, stay in control</p>
        </div>

        <div className="bg-purple-600 rounded-2xl p-5 text-white text-center">
          <p className="text-purple-200 text-sm mb-1">Total Spent</p>
          <p className="text-4xl font-semibold">RM {totalSpent.toFixed(2)}</p>
          <p className="text-purple-200 text-sm mt-1">{expenses.length} expenses recorded</p>
        </div>

        {chartData.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <h2 className="text-sm font-medium text-gray-500 mb-4">Spending by category</h2>
            <ResponsiveContainer width="100%" height={180}>
              <BarChart data={chartData}>
                <XAxis dataKey="name" tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12 }} axisLine={false} tickLine={false} />
                <Tooltip formatter={(val) => [`RM ${val.toFixed(2)}`, 'Total']} />
                <Bar dataKey="total" radius={[6, 6, 0, 0]}>
                  {chartData.map((entry) => (
                    <Cell key={entry.name} fill={COLORS[entry.name] || '#94a3b8'} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}

        {/* AI Insights */}
        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-sm font-medium text-gray-500">🤖 AI Spending Insights</h2>
            <button
              onClick={analyzeExpenses}
              disabled={analyzing || expenses.length === 0}
              className="text-sm bg-purple-600 hover:bg-purple-700 text-white px-4 py-1.5 rounded-xl transition-colors disabled:opacity-50"
            >
              {analyzing ? 'Analyzing...' : 'Analyze my spending'}
            </button>
          </div>
          {insight && (
            <div className="text-sm text-gray-700 whitespace-pre-line leading-relaxed bg-purple-50 rounded-xl p-4">
              {insight}
            </div>
          )}
          {!insight && !analyzing && (
            <p className="text-xs text-gray-400">Click the button to get AI-powered insights on your spending habits.</p>
          )}
        </div>

        <div className="bg-white rounded-2xl p-5 border border-gray-100">
          <h2 className="text-sm font-medium text-gray-500 mb-4">Add new expense</h2>
          <div className="space-y-3">
            <input
              type="number" placeholder="Amount (RM)"
              value={form.amount}
              onChange={e => setForm({ ...form, amount: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            />
            <select
              value={form.category}
              onChange={e => setForm({ ...form, category: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            >
              {CATEGORIES.map(c => <option key={c}>{c}</option>)}
            </select>
            <input
              type="text" placeholder="Note (optional)"
              value={form.note}
              onChange={e => setForm({ ...form, note: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            />
            <input
              type="date" value={form.date}
              onChange={e => setForm({ ...form, date: e.target.value })}
              className="w-full border border-gray-200 rounded-xl px-4 py-2.5 text-gray-800 focus:outline-none focus:ring-2 focus:ring-purple-300"
            />
            <button
              onClick={handleSubmit} disabled={loading}
              className="w-full bg-purple-600 hover:bg-purple-700 text-white font-medium py-2.5 rounded-xl transition-colors disabled:opacity-50"
            >
              {loading ? 'Saving...' : 'Add Expense'}
            </button>
            {success && <p className="text-center text-green-600 text-sm">✅ Expense saved!</p>}
          </div>
        </div>

        {expenses.length > 0 && (
          <div className="bg-white rounded-2xl p-5 border border-gray-100">
            <h2 className="text-sm font-medium text-gray-500 mb-4">Recent expenses</h2>
            <div className="space-y-2">
              {expenses.map(e => (
                <div key={e.id} className="flex items-center justify-between py-2 border-b border-gray-50 last:border-0">
                  <div className="flex items-center gap-3">
                    <span className="text-xs px-2 py-1 rounded-lg font-medium"
                      style={{ background: COLORS[e.category] + '22', color: COLORS[e.category] }}>
                      {e.category}
                    </span>
                    <div>
                      <p className="text-sm text-gray-700">{e.note || '—'}</p>
                      <p className="text-xs text-gray-400">{e.date}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3">
                    <span className="text-sm font-medium text-gray-800">RM {e.amount.toFixed(2)}</span>
                    <button onClick={() => handleDelete(e.id)} className="text-gray-300 hover:text-red-400 text-xs transition-colors">✕</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

      </div>
    </div>
  )
}
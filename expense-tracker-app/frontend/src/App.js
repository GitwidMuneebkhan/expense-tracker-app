import { BrowserRouter, Routes, Route, Link } from 'react-router-dom';
import { createContext, useContext, useState, useEffect } from 'react';
import axios from 'axios';

const AuthContext = createContext();
const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => JSON.parse(localStorage.getItem('user')));
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const save = d => { localStorage.setItem('token', d.token); localStorage.setItem('user', JSON.stringify(d.user)); setToken(d.token); setUser(d.user); };
  const login = async (email, password) => save((await axios.post('/api/auth/login', { email, password })).data);
  const register = async (name, email, password) => save((await axios.post('/api/auth/register', { name, email, password })).data);
  const logout = () => { localStorage.clear(); setToken(null); setUser(null); };
  return <AuthContext.Provider value={{ user, token, login, register, logout }}>{children}</AuthContext.Provider>;
};
const useAuth = () => useContext(AuthContext);

function Dashboard() {
  const { token } = useAuth();
  const [summary, setSummary] = useState(null);
  const [expenses, setExpenses] = useState([]);
  const [form, setForm] = useState({ title: '', amount: '', category: 'Food', type: 'expense', note: '' });
  const h = { headers: { Authorization: `Bearer ${token}` } };

  const load = () => {
    axios.get('/api/expenses', h).then(r => setExpenses(r.data));
    axios.get('/api/expenses/summary', h).then(r => setSummary(r.data));
  };
  useEffect(() => { load(); }, []);

  const add = async () => {
    await axios.post('/api/expenses', form, h);
    setForm({ title: '', amount: '', category: 'Food', type: 'expense', note: '' });
    load();
  };
  const del = async (id) => { await axios.delete(`/api/expenses/${id}`, h); load(); };

  const categories = ['Food', 'Transport', 'Rent', 'Utilities', 'Shopping', 'Health', 'Entertainment', 'Salary', 'Other'];

  return (
    <div>
      <h2>My Budget</h2>
      {summary && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: '1rem', marginBottom: '2rem' }}>
          {[['Total Income', `PKR ${summary.income.toLocaleString()}`, '#27ae60'],
            ['Total Spent', `PKR ${summary.spent.toLocaleString()}`, '#e74c3c'],
            ['Balance', `PKR ${summary.balance.toLocaleString()}`, summary.balance >= 0 ? '#2980b9' : '#c0392b']
          ].map(([l, v, c]) => (
            <div key={l} style={{ background: c, color: 'white', padding: '1.2rem', borderRadius: '8px', textAlign: 'center' }}>
              <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{v}</div>
              <div style={{ opacity: 0.9 }}>{l}</div>
            </div>
          ))}
        </div>
      )}
      <div style={{ background: '#f9f9f9', border: '1px solid #ddd', borderRadius: '8px', padding: '1.5rem', marginBottom: '2rem' }}>
        <h3 style={{ margin: '0 0 1rem' }}>Add Transaction</h3>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr', gap: '0.8rem', marginBottom: '0.8rem' }}>
          <input placeholder="Title" value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            style={{ padding: '0.6rem', borderRadius: '4px', border: '1px solid #ccc' }} />
          <input type="number" placeholder="Amount" value={form.amount} onChange={e => setForm({ ...form, amount: e.target.value })}
            style={{ padding: '0.6rem', borderRadius: '4px', border: '1px solid #ccc' }} />
          <select value={form.category} onChange={e => setForm({ ...form, category: e.target.value })}
            style={{ padding: '0.6rem', borderRadius: '4px', border: '1px solid #ccc' }}>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
          <select value={form.type} onChange={e => setForm({ ...form, type: e.target.value })}
            style={{ padding: '0.6rem', borderRadius: '4px', border: '1px solid #ccc' }}>
            <option value="expense">Expense</option>
            <option value="income">Income</option>
          </select>
        </div>
        <button onClick={add} style={{ background: '#2c3e50', color: 'white', border: 'none', padding: '0.6rem 1.5rem', borderRadius: '4px', cursor: 'pointer' }}>Add</button>
      </div>
      <h3>Transactions</h3>
      <div style={{ display: 'grid', gap: '0.6rem' }}>
        {expenses.map(e => (
          <div key={e._id} style={{ background: 'white', border: '1px solid #eee', borderRadius: '8px', padding: '0.8rem 1rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderLeft: `4px solid ${e.type === 'income' ? '#27ae60' : '#e74c3c'}` }}>
            <div>
              <strong>{e.title}</strong>
              <span style={{ marginLeft: '0.8rem', background: '#f0f0f0', padding: '0.1rem 0.6rem', borderRadius: '20px', fontSize: '0.8rem' }}>{e.category}</span>
            </div>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
              <span style={{ color: e.type === 'income' ? '#27ae60' : '#e74c3c', fontWeight: 'bold' }}>{e.type === 'income' ? '+' : '-'} PKR {e.amount.toLocaleString()}</span>
              <button onClick={() => del(e._id)} style={{ background: 'none', border: '1px solid #e74c3c', color: '#e74c3c', padding: '0.2rem 0.6rem', borderRadius: '4px', cursor: 'pointer', fontSize: '0.8rem' }}>Delete</button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

const s = { input: { width: '100%', padding: '0.6rem', marginBottom: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }, btn: { background: '#2c3e50', color: 'white', border: 'none', padding: '0.6rem', borderRadius: '4px', cursor: 'pointer', width: '100%' } };
function Login() {
  const [form, setForm] = useState({ email: '', password: '' }); const { login } = useAuth();
  return <div style={{ maxWidth: '400px', margin: '0 auto' }}><h2>Login</h2>
    <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={s.input} />
    <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={s.input} />
    <button onClick={() => login(form.email, form.password)} style={s.btn}>Login</button></div>;
}
function Register() {
  const [form, setForm] = useState({ name: '', email: '', password: '' }); const { register } = useAuth();
  return <div style={{ maxWidth: '400px', margin: '0 auto' }}><h2>Register</h2>
    <input placeholder="Name" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} style={s.input} />
    <input placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} style={s.input} />
    <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} style={s.input} />
    <button onClick={() => register(form.name, form.email, form.password)} style={s.btn}>Register</button></div>;
}

const Navbar = () => {
  const { user, logout } = useAuth();
  return <nav style={{ background: '#2c3e50', padding: '1rem 2rem', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
    <Link to="/" style={{ color: '#f1c40f', fontWeight: 'bold', textDecoration: 'none' }}>💰 BudgetTracker</Link>
    <div style={{ display: 'flex', gap: '1rem', alignItems: 'center' }}>
      {user ? <button onClick={logout} style={{ background: '#e74c3c', color: 'white', border: 'none', padding: '0.4rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>Logout</button>
        : <><Link to="/login" style={{ color: 'white', textDecoration: 'none' }}>Login</Link><Link to="/register" style={{ color: 'white', textDecoration: 'none', marginLeft: '1rem' }}>Register</Link></>}
    </div>
  </nav>;
};

function App() {
  return <AuthProvider><BrowserRouter><Navbar />
    <div style={{ maxWidth: '900px', margin: '2rem auto', padding: '0 1rem' }}>
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
      </Routes>
    </div>
  </BrowserRouter></AuthProvider>;
}
export default App;

import { NavLink, Route, Routes } from 'react-router-dom';
import Home from './pages/Home';
import Library from './pages/Library';
import Reader from './pages/Reader';
import Quiz from './pages/Quiz';
import Words from './pages/Words';
import Exam from './pages/Exam';
import ExamTeil1 from './pages/ExamTeil1';
import Account from './pages/Account';
import { useAuthListener } from './store';

const TABS = [
  { to: '/', label: 'Path', end: true },
  { to: '/library', label: 'Library' },
  { to: '/exam', label: 'Exam' },
  { to: '/words', label: 'Words' },
];

export default function App() {
  useAuthListener();
  return (
    <div className="shell">
      <main className="page">
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/library" element={<Library />} />
          <Route path="/read/:id" element={<Reader />} />
          <Route path="/quiz/:id" element={<Quiz />} />
          <Route path="/words" element={<Words />} />
          <Route path="/exam" element={<Exam />} />
          <Route path="/exam/teil1/:id" element={<ExamTeil1 />} />
          <Route path="/account" element={<Account />} />
          <Route path="*" element={<Home />} />
        </Routes>
      </main>
      <nav className="tabbar" aria-label="Main">
        {TABS.map((t) => (
          <NavLink key={t.to} to={t.to} end={t.end} className={({ isActive }) => 'tab' + (isActive ? ' active' : '')}>
            <span className="tab-bar" aria-hidden="true" />
            {t.label}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}

import { useEffect, useMemo, useState } from 'react'
import {
  ArrowRight, Bell, Building2, Check, CheckCircle2, ChevronDown, CircleHelp, ClipboardList, Clock,
  Download, FileCheck2, FilePlus2, Globe, GraduationCap, HeartHandshake, LayoutDashboard, Leaf, LogOut, MapPin,
  Menu, Moon, Plus, Printer, Search, ShieldCheck, Sparkles, Sun, UploadCloud, UserRound, UsersRound, X
} from 'lucide-react'
import CityScene from './CityScene'
import { api } from './api'
import { languages, translations } from './i18n'

const categories = ['Education', 'Healthcare', 'Water and Sanitation', 'Agriculture', 'Environment', 'Infrastructure']
const statusOrder = ['Submitted', 'Under Review', 'In Progress', 'Resolved']
const roleKeys = ['citizen', 'university', 'industry']
const roleIcons = { citizen: UserRound, university: GraduationCap, industry: Building2 }

function formatAckId(id) {
  return `ACK-CC-${String(id).padStart(4, '0')}`
}

function formatSubmittedDate(value) {
  if (!value) return ''
  const parsed = new Date(value)
  return Number.isNaN(parsed.getTime()) ? String(value) : parsed.toLocaleString()
}

function escapeHtml(text) {
  return String(text ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;')
}

function buildAcknowledgementHtml(problem, user, t) {
  const ack = t.dash.ack
  const ref = formatAckId(problem.id)
  const reporter = problem.reporter_name || user?.name || t.dash.communityMember
  const submitted = formatSubmittedDate(problem.created_at)
  const category = t.categories[problem.category] || problem.category
  const status = t.statuses[problem.status] || problem.status
  const verification = problem.verified ? ack.verified : ack.pendingVerification
  return `<!doctype html>
<html><head><meta charset="utf-8"><title>${escapeHtml(ack.title)} - ${escapeHtml(ref)}</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f4f8fb;color:#102a4d;margin:0;padding:32px}
  .sheet{max-width:720px;margin:auto;background:#fff;border:1px solid #d9e6ee;border-radius:14px;padding:32px;box-shadow:0 12px 32px rgba(10,42,89,.08)}
  .top{display:flex;justify-content:space-between;align-items:flex-start;border-bottom:2px solid #e6f0f5;padding-bottom:18px;margin-bottom:20px;gap:16px}
  .brand{font-weight:800;letter-spacing:.06em;color:#092555;font-size:15px}
  .brand b{color:#1baac4}
  .kicker{font-size:11px;letter-spacing:.12em;text-transform:uppercase;color:#1591be;font-weight:700;margin-top:8px}
  h1{font-size:22px;margin:6px 0 6px;color:#0b2b57}
  .sub{font-size:13px;color:#5d7289;margin:0;line-height:1.5}
  .ref{background:#e9fbfd;border:1px solid #bceaf0;color:#0b5e7a;padding:10px 14px;border-radius:10px;text-align:right;white-space:nowrap}
  .ref small{display:block;font-size:10px;text-transform:uppercase;letter-spacing:.08em;color:#1587a8}
  .ref strong{font-size:16px}
  .grid{display:grid;grid-template-columns:1fr 1fr;gap:14px;margin:18px 0}
  .box{background:#f8fbfd;border:1px solid #e3edf3;border-radius:10px;padding:12px 14px}
  .box small{display:block;font-size:11px;color:#6c8297;margin-bottom:4px}
  .box b{font-size:13px;color:#102a4d}
  .desc{background:#f8fbfd;border:1px solid #e3edf3;border-radius:10px;padding:14px;margin-top:12px}
  .desc small{display:block;font-size:11px;color:#6c8297;margin-bottom:6px}
  .desc p{margin:0;font-size:13px;line-height:1.6}
  .foot{margin-top:24px;padding-top:14px;border-top:1px dashed #d3e2ec;font-size:12px;color:#6e8397;display:flex;justify-content:space-between}
  @media print{body{background:#fff;padding:0}.sheet{box-shadow:none;border:0}}
</style></head><body><div class="sheet">
  <div class="top"><div><div class="brand">CIVIC <b>CONNECT</b></div><div class="kicker">${escapeHtml(ack.kicker)}</div><h1>${escapeHtml(ack.title)}</h1><p class="sub">${escapeHtml(ack.subtitle)}</p></div><div class="ref"><small>${escapeHtml(ack.refNo)}</small><strong>${escapeHtml(ref)}</strong></div></div>
  <div class="grid">
    <div class="box"><small>${escapeHtml(ack.reportedBy)}</small><b>${escapeHtml(reporter)}</b></div>
    <div class="box"><small>${escapeHtml(ack.submittedOn)}</small><b>${escapeHtml(submitted)}</b></div>
    <div class="box"><small>${escapeHtml(ack.category)}</small><b>${escapeHtml(category)}</b></div>
    <div class="box"><small>${escapeHtml(ack.location)}</small><b>${escapeHtml(problem.location)}</b></div>
    <div class="box"><small>${escapeHtml(ack.currentStatus)}</small><b>${escapeHtml(status)}</b></div>
    <div class="box"><small>${escapeHtml(ack.verification)}</small><b>${escapeHtml(verification)}</b></div>
  </div>
  <div class="desc"><small>${escapeHtml(ack.problemTitle)}</small><b>${escapeHtml(problem.title)}</b></div>
  <div class="desc"><small>${escapeHtml(ack.description)}</small><p>${escapeHtml(problem.description)}</p></div>
  <div class="foot"><span>${escapeHtml(ack.footerNote)}</span><span>${escapeHtml(ref)}</span></div>
</div></body></html>`
}

function downloadAcknowledgement(problem, user, t) {
  const html = buildAcknowledgementHtml(problem, user, t)
  const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `CivicConnect-${formatAckId(problem.id)}.html`
  document.body.appendChild(link)
  link.click()
  link.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

function printAcknowledgement(problem, user, t) {
  const win = window.open('', '_blank', 'width=820,height=740')
  if (!win) { window.print(); return }
  win.document.write(buildAcknowledgementHtml(problem, user, t))
  win.document.close()
  win.focus()
  win.print()
}

function safeUser() {
  try { return JSON.parse(localStorage.getItem('civic_user')) } catch { return null }
}

function StatusPill({ status, label }) {
  const cls = status.toLowerCase().replaceAll(' ', '-')
  return <span className={`status ${cls}`}><span />{label || status}</span>
}

function CategoryIcon({ category }) {
  return <span className={`category-dot ${category.toLowerCase().replaceAll(' ', '-')}`}>{category.slice(0, 1)}</span>
}

function Toast({ message, onClose }) {
  useEffect(() => { const id = setTimeout(onClose, 3600); return () => clearTimeout(id) }, [onClose])
  return <div className="toast"><CheckCircle2 size={18} />{message}<button onClick={onClose}><X size={15} /></button></div>
}

function PreferenceControls({ lang, setLang, theme, setTheme, t, compact = false }) {
  const nextLabel = theme === 'dark' ? t.theme.toLight : t.theme.toDark
  return <div className={`pref-controls${compact ? ' compact' : ''}`}>
    <label className="lang-select" aria-label={t.langLabel}>
      <Globe size={15} />
      <select value={lang} onChange={(e) => setLang(e.target.value)} aria-label={t.langLabel}>
        {languages.map((item) => <option key={item.code} value={item.code}>{item.label}</option>)}
      </select>
    </label>
    <button
      type="button"
      className="theme-toggle"
      onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
      aria-label={nextLabel}
      title={nextLabel}
    >
      {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
      <span>{nextLabel}</span>
    </button>
  </div>
}

function HomeHeader({ onAuth, onHome, prefs }) {
  const [open, setOpen] = useState(false)
  const { t } = prefs
  const scroll = (id) => { setOpen(false); document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' }) }
  return <header className="topbar">
    <button className="brand" onClick={onHome}><span className="brand-mark"><span /></span><span>CIVIC <b>CONNECT</b></span></button>
    <nav className={open ? 'nav open' : 'nav'}>
      <button onClick={() => scroll('home')}>{t.nav.home}</button>
      <button onClick={() => scroll('about')}>{t.nav.about}</button>
      <button onClick={() => scroll('how-it-works')}>{t.nav.how}</button>
      <div className="mobile-prefs"><PreferenceControls {...prefs} /></div>
      <button className="mobile-signin" onClick={() => onAuth('login')}>{t.nav.signIn}</button>
    </nav>
    <div className="topbar-actions">
      <PreferenceControls {...prefs} />
      <button className="button button-small nav-signin" onClick={() => onAuth('login')}>{t.nav.signIn} <ArrowRight size={15} /></button>
    </div>
    <button className="menu-button" onClick={() => setOpen(!open)} aria-label="Toggle navigation"><Menu /></button>
  </header>
}

function Landing({ onAuth, prefs }) {
  const { t, theme } = prefs
  return <div className="landing">
    <HomeHeader onAuth={onAuth} onHome={() => document.getElementById('home')?.scrollIntoView({ behavior: 'smooth' })} prefs={prefs} />
    <main>
      <section className="hero" id="home">
        <div className="hero-copy">
          <div className="eyebrow"><Sparkles size={15} /> {t.hero.eyebrow}</div>
          <h1>{t.hero.titleStart} <em>{t.hero.titleEm}</em> {t.hero.titleEnd}</h1>
          <p>{t.hero.desc}</p>
          <div className="hero-actions">
            <button className="button button-primary" onClick={() => onAuth('register')}>{t.hero.getStarted} <ArrowRight size={18} /></button>
            <button className="text-button" onClick={() => document.getElementById('about')?.scrollIntoView({ behavior: 'smooth' })}>{t.hero.explore} <span>↗</span></button>
          </div>
          <div className="trust-row">
            <div className="avatars"><span>PS</span><span>AK</span><span>RM</span><span>+</span></div>
            <p><b>2,400+</b> {t.hero.trustPrefix}</p>
          </div>
        </div>
        <div className="city-wrap">
          <div className="orbit orbit-one" /><div className="orbit orbit-two" />
          <div className="city-label label-one"><span className="pulse" /> {t.hero.liveIdeas}</div>
          <div className="city-label label-two"><Check size={14} /> {t.hero.solvingTogether}</div>
          <CityScene dark={theme === 'dark'} />
          <div className="city-caption"><span><i />{t.hero.cityTitle}</span><small>{t.hero.citySubtitle}</small></div>
        </div>
      </section>
      <section className="impact-strip" aria-label="Civic Connect impact">
        <div><strong>0</strong><span>{t.impact.reported}</span></div><i />
        <div><strong>0</strong><span>{t.impact.collaborations}</span></div><i />
        <div><strong>0</strong><span>{t.impact.solutions}</span></div><i />
        <div><strong>0</strong><span>{t.impact.institutions}</span></div>
      </section>
      <section className="feature-section section" id="about">
        <div className="section-intro"><span className="section-kicker">{t.about.kicker}</span><h2>{t.about.title}</h2><p>{t.about.desc}</p></div>
        <div className="feature-grid">
          <article className="feature-card citizen-card"><div className="feature-icon"><UserRound /></div><h3>{t.about.citizenTitle}</h3><p>{t.about.citizenDesc}</p><button onClick={() => onAuth('register')}>{t.about.citizenBtn} <ArrowRight size={16} /></button><div className="card-art waves"><span /><span /><span /></div></article>
          <article className="feature-card university-card"><div className="feature-icon"><GraduationCap /></div><h3>{t.about.universityTitle}</h3><p>{t.about.universityDesc}</p><button onClick={() => onAuth('register')}>{t.about.universityBtn} <ArrowRight size={16} /></button><div className="card-art books"><i /><i /><i /></div></article>
          <article className="feature-card industry-card"><div className="feature-icon"><Building2 /></div><h3>{t.about.industryTitle}</h3><p>{t.about.industryDesc}</p><button onClick={() => onAuth('register')}>{t.about.industryBtn} <ArrowRight size={16} /></button><div className="card-art blocks"><i /><i /><i /></div></article>
        </div>
      </section>
      <section className="how-section section" id="how-it-works">
        <div className="section-intro centered"><span className="section-kicker">{t.how.kicker}</span><h2>{t.how.title}</h2></div>
        <div className="steps">
          {t.how.steps.map(([n, title, body]) => <article className="step" key={n}><span>{n}</span><div className="step-icon">{n === '01' ? <FilePlus2 /> : n === '02' ? <HeartHandshake /> : <Leaf />}</div><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </section>
      <section className="cta-section"><div><span className="section-kicker">{t.cta.kicker}</span><h2>{t.cta.titleLine1}<br />{t.cta.titleLine2}</h2></div><button className="button button-light" onClick={() => onAuth('register')}>{t.cta.button} <ArrowRight size={18} /></button></section>
    </main>
    <footer><div className="brand"><span className="brand-mark"><span /></span><span>CIVIC <b>CONNECT</b></span></div><p>{t.brandSub}</p><small>{t.footer}</small></footer>
  </div>
}

function Auth({ mode, onClose, onAuthenticated, prefs }) {
  const { t } = prefs
  const [activeMode, setActiveMode] = useState(mode)
  const [role, setRole] = useState('citizen')
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const isRegister = activeMode === 'register'
  const selectedRoleLabel = t.roles[role] || t.roles.citizen
  const setValue = (key) => (e) => setForm((old) => ({ ...old, [key]: e.target.value }))
  async function submit(e) {
    e.preventDefault(); setBusy(true); setError('')
    try {
      const data = isRegister ? await api.register({ ...form, role }) : await api.login({ email: form.email, password: form.password, role })
      localStorage.setItem('civic_token', data.access_token)
      localStorage.setItem('civic_user', JSON.stringify(data.user))
      onAuthenticated(data.user)
    } catch (err) { setError(err.message) } finally { setBusy(false) }
  }
  return <div className="auth-page">
    <div className="auth-top-controls">
      <PreferenceControls {...prefs} />
      <button className="auth-close" onClick={onClose} aria-label="Close"><X /></button>
    </div>
    <div className="auth-panel"><div className="auth-aside"><div className="brand"><span className="brand-mark"><span /></span><span>CIVIC <b>CONNECT</b></span></div><div className="auth-aside-content"><span className="eyebrow"><Sparkles size={14} /> {t.auth.eyebrow}</span><h2>{t.auth.asideTitle}</h2><p>{t.auth.asideDesc}</p><div className="mini-city"><span className="mini-building a" /><span className="mini-building b" /><span className="mini-building c" /><span className="mini-tree t1" /><span className="mini-tree t2" /><i /></div></div><small>{t.brandSub}</small></div>
      <div className="auth-form-wrap"><div className="auth-title"><span className="section-kicker">{t.auth.kicker}</span><h1>{isRegister ? t.auth.createTitle : t.auth.loginTitle}</h1><p>{isRegister ? t.auth.createDesc : t.auth.loginDesc}</p></div>
        <div className="auth-toggle"><button className={!isRegister ? 'active' : ''} onClick={() => setActiveMode('login')}>{t.auth.signIn}</button><button className={isRegister ? 'active' : ''} onClick={() => setActiveMode('register')}>{t.auth.register}</button></div>
        <form onSubmit={submit}>
          <label className="input-label">{t.auth.joiningAs}</label><div className="role-tabs">{roleKeys.map((value) => { const Icon = roleIcons[value]; return <button type="button" key={value} className={role === value ? 'active' : ''} onClick={() => setRole(value)}><Icon size={17} />{t.roles[value]}</button> })}</div>
          {isRegister && <label>{t.auth.fullName}<input required value={form.name} onChange={setValue('name')} placeholder={t.auth.namePlaceholder} /></label>}
          <label>{t.auth.email}<input type="email" required value={form.email} onChange={setValue('email')} placeholder={t.auth.emailPlaceholder} /></label>
          <label>{t.auth.password}<input type="password" required minLength="6" value={form.password} onChange={setValue('password')} placeholder={t.auth.passwordPlaceholder} /></label>
          {error && <div className="form-error">{error}</div>}
          <button className="button button-primary full" disabled={busy}>{busy ? t.auth.pleaseWait : isRegister ? t.auth.createBtn(selectedRoleLabel) : t.auth.loginBtn} <ArrowRight size={18} /></button>
        </form>
        <div className="admin-link"><ShieldCheck size={15} /> {t.auth.adminPrompt} <button onClick={() => { setRole('admin'); setActiveMode('login') }}>{t.auth.adminSignIn}</button></div>
      </div>
    </div>
  </div>
}

function DashboardHeader({ user, onLogout, prefs }) {
  const [open, setOpen] = useState(false)
  const { t } = prefs
  return <header className="dash-header"><div className="brand"><span className="brand-mark"><span /></span><span>CIVIC <b>CONNECT</b></span></div><div className="dash-header-right"><PreferenceControls {...prefs} compact /><button className="notification"><Bell size={19} /><span /></button><button className="profile-button" onClick={() => setOpen(!open)}><span className="profile-initial">{user.name?.slice(0, 1).toUpperCase()}</span><span><b>{user.name}</b><small>{t.roles[user.role] || user.role}</small></span><ChevronDown size={15} /></button>{open && <div className="profile-menu"><button onClick={onLogout}><LogOut size={15} /> {t.dash.signOut}</button></div>}</div></header>
}

function getSidebarMenu(role, t) {
  const m = t.dash.menu
  return role === 'citizen' ? [['overview', LayoutDashboard, m.overview], ['report', FilePlus2, m.report], ['my-problems', ClipboardList, m.myProblems], ['status', Clock, m.status]]
    : role === 'admin' ? [['overview', LayoutDashboard, m.overview], ['reports', ClipboardList, m.reports], ['users', UsersRound, m.users], ['collaborations', HeartHandshake, m.collaborations]]
    : [['overview', LayoutDashboard, m.overview], ['problems', ClipboardList, m.problems], ['collaborations', HeartHandshake, m.collaborations]]
}

function Sidebar({ role, active, setActive, onLogout, t }) {
  const menu = getSidebarMenu(role, t)
  return <aside className="sidebar"><div className="sidebar-role">{role === 'admin' ? <ShieldCheck /> : role === 'university' ? <GraduationCap /> : role === 'industry' ? <Building2 /> : <UserRound />}<span>{role === 'admin' ? t.roles.admin : `${t.roles[role] || role} ${t.dash.portalSuffix}`}</span></div><nav>{menu.map(([key, Icon, label]) => <button key={key} onClick={() => setActive(key)} className={active === key ? 'active' : ''}><Icon size={19} />{label}</button>)}</nav><div className="sidebar-bottom"><button><CircleHelp size={19} />{t.dash.help}</button><button onClick={onLogout}><LogOut size={19} />{t.dash.signOut}</button></div></aside>
}

function StatCard({ icon: Icon, color, number, label, small }) {
  return <article className="stat-card"><div className={`stat-icon ${color}`}><Icon size={21} /></div><div><strong>{number}</strong><span>{label}</span>{small && <small>{small}</small>}</div></article>
}

function ProblemsTable({ problems, action, actionText, showReporter = false, t }) {
  const cols = t.dash.tableCols
  return <div className="table-shell"><table><thead><tr><th>{cols.problem}</th><th>{cols.category}</th>{showReporter && <th>{cols.reportedBy}</th>}<th>{cols.location}</th><th>{cols.status}</th><th /></tr></thead><tbody>{problems.map((problem) => <tr key={problem.id}><td><div className="problem-title"><CategoryIcon category={problem.category} /><span><b>{problem.title}</b><small>{formatAckId(problem.id)} · {formatSubmittedDate(problem.created_at)}</small></span></div></td><td>{t.categories[problem.category] || problem.category}</td>{showReporter && <td>{problem.reporter_name || t.dash.communityMember}</td>}<td><span className="location"><MapPin size={14} />{problem.location}</span></td><td><StatusPill status={problem.status} label={t.statuses[problem.status] || problem.status} /></td><td>{action && <button className="table-action" onClick={() => action(problem)}>{actionText || t.dash.viewDetails}<ArrowRight size={14} /></button>}</td></tr>)}</tbody></table>{!problems.length && <div className="empty-state">{t.dash.emptyTable}</div>}</div>
}

function ProblemCards({ problems, onInterest, onSolution, role, t }) {
  return <>{problems.length ? <div className="problem-cards">{problems.map((p) => <article className="problem-card" key={p.id}><div className="problem-card-top"><CategoryIcon category={p.category} /><span>{t.categories[p.category] || p.category}</span><StatusPill status={p.status} label={t.statuses[p.status] || p.status} /></div><h3>{p.title}</h3><p>{p.description}</p><div className="problem-meta"><span><MapPin size={14} />{p.location}</span><span><HeartHandshake size={14} />{p.interests || 0} {t.dash.interestedCount}</span></div><div className="problem-card-actions"><button className="outline-button" onClick={() => onInterest(p)}>{role === 'industry' ? t.dash.offerSupport : t.dash.imInterested}</button>{role === 'university' && <button className="button button-small button-primary" onClick={() => onSolution(p)}>{t.dash.proposeSolution}</button>}</div></article>)}</div> : <div className="empty-state">{t.dash.emptyCards}</div>}</>
}

function ReportForm({ onSubmit, onCancel, t }) {
  const [form, setForm] = useState({ title: '', description: '', category: 'Infrastructure', location: '', image_url: '' })
  const [fileName, setFileName] = useState('')
  const [busy, setBusy] = useState(false)
  const rm = t.dash.reportModal
  const update = (key) => (e) => setForm((o) => ({ ...o, [key]: e.target.value }))
  const file = (e) => { const picked = e.target.files?.[0]; if (!picked) return; setFileName(picked.name); const reader = new FileReader(); reader.onload = () => setForm((o) => ({ ...o, image_url: reader.result })); reader.readAsDataURL(picked) }
  async function submit(e) { e.preventDefault(); setBusy(true); await onSubmit(form); setBusy(false) }
  return <div className="modal-backdrop"><section className="modal report-modal"><button className="modal-close" onClick={onCancel}><X /></button><span className="section-kicker">{rm.kicker}</span><h2>{rm.title}</h2><p>{rm.desc}</p><form onSubmit={submit}><div className="form-grid"><label>{rm.problemTitle}<input required value={form.title} onChange={update('title')} placeholder={rm.titlePlaceholder} /></label><label>{rm.category}<select value={form.category} onChange={update('category')}>{categories.map((c) => <option key={c} value={c}>{t.categories[c] || c}</option>)}</select></label></div><label>{rm.location}<input required value={form.location} onChange={update('location')} placeholder={rm.locationPlaceholder} /></label><label>{rm.describe}<textarea required rows="4" value={form.description} onChange={update('description')} placeholder={rm.describePlaceholder} /></label><label className="upload-box"><input type="file" accept="image/*" onChange={file} /><UploadCloud size={21} /><span>{fileName || rm.upload}</span><small>{rm.uploadNote}</small></label><div className="modal-actions"><button type="button" className="outline-button" onClick={onCancel}>{rm.cancel}</button><button className="button button-primary" disabled={busy}>{busy ? rm.submitting : rm.submit} <ArrowRight size={17} /></button></div></form></section></div>
}

function SolutionForm({ problem, onSubmit, onCancel, t }) {
  const [text, setText] = useState('')
  const sm = t.dash.solutionModal
  return <div className="modal-backdrop"><section className="modal solution-modal"><button className="modal-close" onClick={onCancel}><X /></button><span className="section-kicker">{sm.kicker}</span><h2>{sm.title}</h2><p>{sm.forLabel} <b>{problem.title}</b></p><textarea rows="6" value={text} onChange={(e) => setText(e.target.value)} placeholder={sm.placeholder} /><div className="modal-actions"><button className="outline-button" onClick={onCancel}>{sm.cancel}</button><button className="button button-primary" onClick={() => onSubmit(text)} disabled={!text.trim()}>{sm.submit} <ArrowRight size={17} /></button></div></section></div>
}

function AcknowledgementModal({ problem, user, onClose, onDownload, t }) {
  const ack = t.dash.ack
  const ref = formatAckId(problem.id)
  const reporter = problem.reporter_name || user?.name || t.dash.communityMember
  const submitted = formatSubmittedDate(problem.created_at)
  return <div className="modal-backdrop"><section className="modal ack-modal"><button className="modal-close" onClick={onClose}><X /></button>
    <div className="ack-header"><div><span className="section-kicker">{ack.kicker}</span><h2>{ack.title}</h2><p>{ack.subtitle}</p></div><div className="ack-ref"><small>{ack.refNo}</small><strong>{ref}</strong></div></div>
    <div className="ack-grid">
      <div><small>{ack.reportedBy}</small><b>{reporter}</b></div>
      <div><small>{ack.submittedOn}</small><b>{submitted}</b></div>
      <div><small>{ack.category}</small><b>{t.categories[problem.category] || problem.category}</b></div>
      <div><small>{ack.location}</small><b>{problem.location}</b></div>
      <div><small>{ack.currentStatus}</small><div><StatusPill status={problem.status} label={t.statuses[problem.status] || problem.status} /></div></div>
      <div><small>{ack.verification}</small><b>{problem.verified ? ack.verified : ack.pendingVerification}</b></div>
    </div>
    <div className="ack-box"><small>{ack.problemTitle}</small><b>{problem.title}</b></div>
    <div className="ack-box"><small>{ack.description}</small><p>{problem.description}</p></div>
    <div className="modal-actions">
      <button type="button" className="outline-button" onClick={() => printAcknowledgement(problem, user, t)}><Printer size={15} /> {ack.print}</button>
      <button type="button" className="button button-primary" onClick={() => onDownload(problem)}><Download size={16} /> {ack.download}</button>
    </div>
  </section></div>
}

function ApplicationStatusSection({ problems, onViewAck, onDownloadAck, t }) {
  const [query, setQuery] = useState('')
  const s = t.dash.appStatus
  const ack = t.dash.ack
  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return problems
    return problems.filter((p) => formatAckId(p.id).toLowerCase().includes(q) || p.title?.toLowerCase().includes(q) || p.location?.toLowerCase().includes(q))
  }, [problems, query])
  return <section className="content-panel">
    <div className="panel-title">
      <div><h2>{s.title}</h2><p>{s.subtitle}</p></div>
      <div className="filter-group status-search"><Search size={16} /><input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={s.searchPlaceholder} /></div>
    </div>
    {!filtered.length ? <div className="empty-state">{s.empty}</div> : <div className="status-list">
      {filtered.map((problem) => {
        const currentIdx = Math.max(0, statusOrder.indexOf(problem.status))
        return <article className="app-status-card" key={problem.id}>
          <div className="app-status-head">
            <div className="app-status-id"><CategoryIcon category={problem.category} /><div><span className="ack-chip">{formatAckId(problem.id)}</span><h3>{problem.title}</h3><small>{t.categories[problem.category] || problem.category} · {problem.location} · {formatSubmittedDate(problem.created_at)}</small></div></div>
            <div className="app-status-badges">
              <StatusPill status={problem.status} label={t.statuses[problem.status] || problem.status} />
              <span className={`verify-chip ${problem.verified ? 'verified' : ''}`}>{problem.verified ? ack.verified : ack.pendingVerification}</span>
            </div>
          </div>
          <div className="status-steps">
            {statusOrder.map((stepKey, idx) => {
              const state = idx < currentIdx ? 'done' : idx === currentIdx ? 'active' : 'upcoming'
              return <div className={`status-step ${state}`} key={stepKey}>
                <span className="status-dot">{idx < currentIdx ? <Check size={12} /> : idx + 1}</span>
                <div><b>{s.stepTitles[idx]}</b><small>{s.stepDescs[idx]}</small></div>
              </div>
            })}
          </div>
          <div className="app-status-foot">
            <span className="partner-interest"><HeartHandshake size={14} /> {s.supporters(problem.interests || 0)}</span>
            <div className="app-status-actions">
              <button type="button" className="outline-button" onClick={() => onViewAck(problem)}><FileCheck2 size={15} /> {ack.button}</button>
              <button type="button" className="button button-small button-primary" onClick={() => onDownloadAck(problem)}><Download size={14} /> {ack.download}</button>
            </div>
          </div>
        </article>
      })}
    </div>}
  </section>
}

function Dashboard({ user, onLogout, prefs }) {
  const { t } = prefs
  const [active, setActive] = useState('overview')
  const [problems, setProblems] = useState([])
  const [stats, setStats] = useState({ problems: 0, submitted: 0, collaborations: 0, solutions: 0 })
  const [filter, setFilter] = useState('All categories')
  const [modal, setModal] = useState(null)
  const [toast, setToast] = useState('')
  const [users, setUsers] = useState([])
  const role = user.role
  const refreshDashboard = () => { api.dashboard().then(setStats).catch(() => {}) }
  useEffect(() => { api.problems().then(setProblems).catch(() => {}); refreshDashboard(); if (role === 'admin') api.users().then(setUsers).catch(() => {}) }, [role])
  const shown = useMemo(() => filter === 'All categories' ? problems : problems.filter((p) => p.category === filter), [filter, problems])
  const citizenReports = useMemo(() => role === 'citizen' ? problems.filter((p) => !p.reporter_id || p.reporter_id === user.id) : problems, [problems, role, user.id])
  const recentCitizenReports = citizenReports.slice(0, 5)
  function handleDownloadAck(problem) { downloadAcknowledgement(problem, user, t); setToast(t.dash.ack.downloaded) }
  async function createProblem(payload) { try { const created = await api.createProblem(payload); setProblems((old) => [created, ...old]); refreshDashboard(); setToast(t.dash.toasts.reportSubmitted); setModal({ type: 'ack', problem: created }) } catch (e) { const created = { ...payload, id: Date.now(), status: 'Submitted', verified: false, created_at: new Date().toISOString(), reporter_name: user.name, reporter_id: user.id, interests: 0 }; setProblems((old) => [created, ...old]); setToast(t.dash.toasts.reportDemo); setModal({ type: 'ack', problem: created }) } }
  async function interest(problem) { try { await api.expressInterest(problem.id); refreshDashboard() } catch {} setProblems((old) => old.map((p) => p.id === problem.id ? { ...p, interests: (p.interests || 0) + 1 } : p)); setToast(t.dash.toasts.interestAdded(problem.title)) }
  async function solution(text) { try { await api.addSolution(modal.problem.id, { content: text }); refreshDashboard() } catch {} setToast(t.dash.toasts.solutionSent); setModal(null) }
  async function review(problem, status) { try { await api.updateProblem(problem.id, { status, verified: true }); refreshDashboard() } catch {} setProblems((old) => old.map((p) => p.id === problem.id ? { ...p, status, verified: true } : p)); setToast(status === 'Under Review' ? t.dash.toasts.reportApproved : t.dash.toasts.reportUpdated) }
  const greeting = role === 'admin' ? t.dash.commandCenter : `${new Date().getHours() < 12 ? t.dash.greetingMorning : t.dash.greetingAfternoon}, ${user.name?.split(' ')[0] || 'there'}.`
  const isExplorer = role === 'university' || role === 'industry'
  const underReviewCount = citizenReports.filter((p) => p.status === 'Under Review').length
  const supportersCount = citizenReports.reduce((sum, p) => sum + (p.interests || 0), 0)
  const awaitingReviewCount = problems.filter((p) => p.status === 'Submitted').length
  const st = t.dash.stats
  const mobileMenu = getSidebarMenu(role, t)
  const headingTitle = active === 'report' ? t.dash.reportProblem : active === 'users' ? t.dash.registeredUsers : active === 'status' ? t.dash.appStatus.title : greeting
  return <div className="dashboard"><DashboardHeader user={user} onLogout={onLogout} prefs={prefs} /><Sidebar role={role} active={active} setActive={setActive} onLogout={onLogout} t={t} /><main className="dash-main">
    <div className="dash-tabs">{mobileMenu.map(([key, Icon, label]) => <button key={key} onClick={() => setActive(key)} className={active === key ? 'active' : ''}><Icon size={15} />{label}</button>)}</div>
    <div className="dash-heading"><div><span className="section-kicker">{role === 'admin' ? t.dash.adminPortal : `${t.roles[role] || role} ${t.dash.workspaceSuffix}`}</span><h1>{headingTitle}</h1><p>{role === 'citizen' ? t.dash.citizenSub : role === 'admin' ? t.dash.adminSub : t.dash.explorerSub}</p></div>{role === 'citizen' && <button className="button button-primary" onClick={() => setModal({ type: 'report' })}><Plus size={18} /> {t.dash.reportProblem}</button>}</div>
    {active === 'report' ? <div className="inline-report"><ReportForm onSubmit={createProblem} onCancel={() => setActive('overview')} t={t} /></div> : active === 'status' ? <ApplicationStatusSection problems={citizenReports} onViewAck={(problem) => setModal({ type: 'ack', problem })} onDownloadAck={handleDownloadAck} t={t} /> : active === 'users' ? <section className="content-panel"><div className="panel-title"><div><h2>{t.dash.usersPanelTitle}</h2><p>{t.dash.usersPanelDesc}</p></div></div><div className="user-list">{(users.length ? users : [{ id: 1, name: 'Priya Nair', email: 'priya@example.com', role: 'citizen' }, { id: 2, name: 'North Valley University', email: 'innovation@nvu.edu', role: 'university' }, { id: 3, name: 'Apex Tech Labs', email: 'team@apex.io', role: 'industry' }]).map((u) => <div className="user-row" key={u.id}><span className="profile-initial">{u.name?.[0]}</span><div><b>{u.name}</b><small>{u.email}</small></div><span className="role-chip">{t.roles[u.role] || u.role}</span><span className="user-active">{t.dash.activeBadge}</span></div>)}</div></section> : <>
      <div className="stats-grid">{role === 'citizen' ? <><StatCard icon={ClipboardList} color="blue" number={citizenReports.length} label={st.reportsSubmitted} small={st.allTime} /><StatCard icon={Search} color="yellow" number={underReviewCount} label={st.underReview} small={st.beingVerified} /><StatCard icon={HeartHandshake} color="green" number={supportersCount} label={st.activeSupporters} small={st.acrossReports} /></> : role === 'admin' ? <><StatCard icon={ClipboardList} color="blue" number={problems.length} label={st.totalReports} small={st.allTime} /><StatCard icon={ShieldCheck} color="yellow" number={awaitingReviewCount} label={st.awaitingReview} small={st.needsAction} /><StatCard icon={HeartHandshake} color="green" number={stats.collaborations} label={st.liveCollab} small={st.acrossAll} /></> : <><StatCard icon={ClipboardList} color="blue" number={problems.length} label={st.openChallenges} small={st.acrossPlatform} /><StatCard icon={HeartHandshake} color="yellow" number={role === 'university' ? stats.solutions : stats.collaborations} label={role === 'university' ? st.proposalsShared : st.projectsSupported} small={st.academicYear} /><StatCard icon={CheckCircle2} color="green" number={stats.solutions} label={st.solutionsLaunched} small={st.partnerTeams} /></>}</div>
      {isExplorer || active === 'problems' ? <section className="content-panel explorer"><div className="panel-title"><div><h2>{t.dash.explorerTitle}</h2><p>{t.dash.explorerDesc}</p></div><div className="filter-group"><Search size={17} /><select value={filter} onChange={(e) => setFilter(e.target.value)}><option value="All categories">{t.categories.all}</option>{categories.map((c) => <option key={c} value={c}>{t.categories[c] || c}</option>)}</select></div></div><ProblemCards problems={shown} role={role} onInterest={interest} onSolution={(problem) => setModal({ type: 'solution', problem })} t={t} /></section> : <section className="content-panel"><div className="panel-title"><div><h2>{role === 'admin' ? t.dash.adminTableTitle : t.dash.citizenTableTitle}</h2><p>{role === 'admin' ? t.dash.adminTableDesc : t.dash.citizenTableDesc}</p></div>{role !== 'admin' && <button className="text-button small-text" onClick={() => setActive(active === 'my-problems' ? 'status' : 'my-problems')}>{active === 'my-problems' ? t.dash.menu.status : t.dash.viewAll} <ArrowRight size={15} /></button>}</div><ProblemsTable problems={role === 'admin' ? problems : active === 'my-problems' ? citizenReports : recentCitizenReports} showReporter={role === 'admin'} action={role === 'admin' ? (p) => review(p, p.status === 'Submitted' ? 'Under Review' : 'In Progress') : (p) => setModal({ type: 'ack', problem: p })} actionText={role === 'admin' ? t.dash.update : t.dash.ack.button} t={t} /></section>}
      {role === 'admin' && <section className="content-panel collaboration-banner"><div className="banner-icon"><HeartHandshake /></div><div><h3>{t.dash.collabBannerTitle(stats.collaborations)}</h3><p>{t.dash.collabBannerDesc(stats.solutions, problems.length)}</p></div><button className="outline-button" onClick={() => setActive('collaborations')}>{t.dash.viewCollaborations}</button></section>}
    </>}
  </main>{modal?.type === 'report' && <ReportForm onSubmit={createProblem} onCancel={() => setModal(null)} t={t} />}{modal?.type === 'solution' && <SolutionForm problem={modal.problem} onSubmit={solution} onCancel={() => setModal(null)} t={t} />}{modal?.type === 'ack' && <AcknowledgementModal problem={modal.problem} user={user} onClose={() => setModal(null)} onDownload={handleDownloadAck} t={t} />}{toast && <Toast message={toast} onClose={() => setToast('')} />}</div>
}

export default function App() {
  const [user, setUser] = useState(safeUser)
  const [auth, setAuth] = useState(null)
  const [lang, setLang] = useState(() => localStorage.getItem('civic_lang') || 'en')
  const [theme, setTheme] = useState(() => localStorage.getItem('civic_theme') || 'light')
  useEffect(() => {
    localStorage.setItem('civic_lang', lang)
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    localStorage.setItem('civic_theme', theme)
    document.documentElement.dataset.theme = theme
  }, [theme])
  const t = translations[lang] || translations.en
  const prefs = { lang, setLang, theme, setTheme, t }
  function logout() { localStorage.removeItem('civic_token'); localStorage.removeItem('civic_user'); setUser(null) }
  if (user) return <Dashboard user={user} onLogout={logout} prefs={prefs} />
  return <>{auth ? <Auth mode={auth} onClose={() => setAuth(null)} onAuthenticated={setUser} prefs={prefs} /> : <Landing onAuth={setAuth} prefs={prefs} />}</>
}

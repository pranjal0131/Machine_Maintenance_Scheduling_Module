import React, { useEffect, useState } from 'react'

const MACHINE_URL = import.meta.env.VITE_MACHINE_SERVICE_URL || (typeof process !== 'undefined' && process.env.MACHINE_SERVICE_URL) || 'http://localhost:4000'
const MAINT_URL = import.meta.env.VITE_MAINTENANCE_SERVICE_URL || (typeof process !== 'undefined' && process.env.MAINTENANCE_SERVICE_URL) || 'http://localhost:4001'

function formatDate(iso){
  if (!iso) return '—'
  const d = new Date(iso)
  if (isNaN(d)) return '—'
  const datePart = d.toLocaleDateString(undefined, { day: '2-digit', month: 'short', year: 'numeric' })
  const timePart = d.toLocaleTimeString(undefined, { hour: '2-digit', minute: '2-digit', hour12: true })
  return `${datePart}, ${timePart}`
}

function statusClass(status){
  if (!status) return ''
  if (status === 'ACTIVE') return 'status-active'
  if (status === 'UNDER_MAINTENANCE') return 'status-maint'
  if (status === 'DOWN' || status === 'OVERDUE') return 'status-down'
  return ''
}

export default function App(){
  const [machines, setMachines] = useState([])
  const [selected, setSelected] = useState(null)
  const [tasks, setTasks] = useState([])
  const [upcoming, setUpcoming] = useState([])
  const [overdue, setOverdue] = useState([])
  const [message, setMessage] = useState(null)
  const [error, setError] = useState(null)

  useEffect(()=>{ fetchMachines(); fetchUpcoming(); fetchOverdue(); }, [])

  const fetchMachines = async()=>{
    const r = await fetch(`${MACHINE_URL}/machines`)
    setMachines(await r.json())
  }

  const selectMachine = async (m) => {
    setSelected(null); setTasks([])
    const r = await fetch(`${MACHINE_URL}/machines/${m.id}`)
    const data = await r.json();
    setSelected(data);

    const tr = await fetch(`${MAINT_URL}/tasks?machine_id=${m.id}`)
    setTasks(await tr.json())
  }

  const fetchUpcoming = async()=>{ const r = await fetch(`${MAINT_URL}/tasks/upcoming?days=7`); setUpcoming(await r.json()) }
  const fetchOverdue = async()=>{ const r = await fetch(`${MAINT_URL}/tasks/overdue`); setOverdue(await r.json()) }

  const schedule = async (e)=>{
    e.preventDefault();
    setError(null); setMessage(null)
    const form = e.target;
    const machineName = form.machine_name.value
    const taskType = form.task_type.value
    const dueDate = form.due_date.value

    if (!machineName || !taskType || !dueDate) { setError('Please fill required fields'); return }

    const machine = machines.find(m => m.name === machineName)
    if (!machine) { setError('Selected machine not found'); return }

    const body = {
      machine_id: machine.id,
      task_type: taskType,
      priority: form.priority.value,
      due_date: dueDate,
      remarks: form.remarks.value
    };

    const res = await fetch(`${MAINT_URL}/tasks`, { method: 'POST', headers: {'Content-Type':'application/json'}, body: JSON.stringify(body) });
    if (!res.ok) { setError('Failed to schedule task'); return }

    setMessage('Maintenance scheduled successfully ✅')
    form.reset()
    fetchMachines(); fetchUpcoming(); fetchOverdue();
    setTimeout(()=>setMessage(null), 3500)
  }

  const completeTask = async (id) => { await fetch(`${MAINT_URL}/tasks/${id}/complete`, { method: 'POST' }); fetchTasksForSelected(); fetchUpcoming(); fetchOverdue(); fetchMachines(); }
  const fetchTasksForSelected = async ()=>{ if (!selected) return; const r = await fetch(`${MAINT_URL}/tasks?machine_id=${selected.machine.id}`); setTasks(await r.json()) }

  const getMachineName = (id) => { const m = machines.find(x=>x.id===id); return m ? m.name : 'Unknown' }

  return (<div className="app">
    <div className="header"><h1>Machine Maintenance</h1></div>
    <div className="row">
      <div className="col">
        <h2>Machines</h2>
        <ul className="list">
          {machines.map(m=> (
            <li key={m.id}>
              <button onClick={()=>selectMachine(m)}>
                <span className={`status-dot ${statusClass(m.status)}`} />
                {m.name} 
                <small className="muted"> — {m.status.replace('_',' ')}</small>
              </button>
            </li>
          ))}
        </ul>
      </div>

      <div className="col col-2">
        <h2>Details</h2>
        {selected ? (<div>
          <h3>{selected.machine.name}</h3>
          <p><b>Location:</b> {selected.machine.location}</p>
          <p><b>Last maintenance:</b> {selected.lastMaintenance ? formatDate(selected.lastMaintenance.completed_at || selected.lastMaintenance.due_date) : '—'}</p>
          <p><b>Next:</b> {selected.nextMaintenance ? formatDate(selected.nextMaintenance.due_date) : 'No upcoming maintenance scheduled'}</p>

          <h4>Tasks</h4>
          {tasks.length===0 ? <p className="muted">No scheduled tasks for this machine</p> : (
            <ul className="list">
              {tasks.map(t=> (
                <li key={t.id}>
                  <div><b>{t.task_type}</b> <span className={`badge ${t.status==='COMPLETED' ? 'badge-completed' : ''}`}>{t.status}</span></div>
                  <div className="muted">{formatDate(t.due_date)} {t.completed_at ? `• Completed: ${formatDate(t.completed_at)}` : ''}</div>
                  {t.status !== 'COMPLETED' && (<button onClick={()=>completeTask(t.id)}>Complete</button>)}
                </li>
              ))}
            </ul>
          )}
        </div>) : <em>Select a machine</em>}

        <h3>Schedule Maintenance</h3>
        <form onSubmit={schedule}>
          <div className="form-row">
            <select name="machine_name" required>
              <option value="">Select Machine</option>
              {machines.map(m => <option key={m.id} value={m.name}>{m.name}</option>)}
            </select>
            <input name="task_type" placeholder="task type" defaultValue="Inspection" required />
          </div>
          <div className="form-row">
            <select name="priority"><option>LOW</option><option>MEDIUM</option><option>HIGH</option></select>
            <input name="due_date" type="date" required />
            <input name="remarks" placeholder="remarks" />
            <button type="submit">Schedule</button>
          </div>
          {error && <div className="notice error">{error}</div>}
          {message && <div className="notice success">{message}</div>}
        </form>
      </div>

      <div className="col">
        <h3>Upcoming (7d)</h3>
        {upcoming.length===0 ? <p>No upcoming maintenance tasks 🎉</p> : (
          <ul className="list">
            {upcoming.map(u=> (
              <li key={u.id}>
                <div><strong>{getMachineName(u.machine_id)}</strong></div>
                <div className="muted">• {u.task_type} — Due: {formatDate(u.due_date)}</div>
              </li>
            ))}
          </ul>
        )}

        <h3>Overdue</h3>
        {overdue.length===0 ? <p>No overdue maintenance 🎉</p> : (
          <ul className="list">
            {overdue.map(o=> (
              <li key={o.id}>
                <div><strong>{getMachineName(o.machine_id)}</strong></div>
                <div className="muted">• {o.task_type} — Due: {formatDate(o.due_date)}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  </div>)
}

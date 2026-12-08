
import { useState } from 'react'
import { useAuth } from './useAuth'

const EMPLOYEE_NAMES = ['Carla', 'Anoushka', 'Chloe', 'Medina', 'Jessica', 'Parul', 'Nikhil', 'Geet']
const OTHER_OPTION = '__other__'

function getEmployeeSelection(value) {
  if (!value) return ''
  return EMPLOYEE_NAMES.includes(value) ? value : OTHER_OPTION
}

function Icon({ name, size = 20 }) {
  const common = {
    width: size,
    height: size,
    viewBox: '0 0 24 24',
    fill: 'none',
    stroke: 'currentColor',
    strokeWidth: 1.8,
    strokeLinecap: 'round',
    strokeLinejoin: 'round',
    'aria-hidden': true,
  }

  const icons = {
    back: (
      <>
        <path d="M19 12H5" />
        <path d="m12 19-7-7 7-7" />
      </>
    ),
    check: <path d="m5 12 4 4L19 6" />,
    edit: (
      <>
        <path d="M12 20h9" />
        <path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L9 17l-4 1 1-4Z" />
      </>
    ),
    lock: (
      <>
        <rect x="3" y="11" width="18" height="11" rx="2" ry="2" />
        <path d="M7 11V7a5 5 0 0 1 10 0v4" />
      </>
    ),
    users: (
      <>
        <path d="M16 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
        <circle cx="10" cy="7" r="4" />
        <path d="M20 21v-2a4 4 0 0 0-3-3.87M16 3.13a4 4 0 0 1 0 7.75" />
      </>
    ),
  }

  return <svg {...common}>{icons[name] || icons.check}</svg>
}

function getTodayDate() {
  const today = new Date()
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')

  return `${year}-${month}-${day}`
}

function formatDueDate(dateString) {
  if (!dateString) return ''

  const cleanDate = String(dateString).split('T')[0]
  const [year, month, day] = cleanDate.split('-').map(Number)
  if (!year || !month || !day) return ''
  const date = new Date(year, month - 1, day)

  if (Number.isNaN(date.getTime())) return ''

  return date.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: year !== new Date().getFullYear() ? 'numeric' : undefined,
  })
}

function isTaskOverdue(task) {
  return Boolean(
    !task.completed &&
    task.due_date &&
    task.due_date < getTodayDate()
  )
}

function Tasks({ tasks, onBack, onAddTask, onToggleTask, onUpdateTask, onAddPrivateTask }) {
  const { isAuthorized, profile } = useAuth()
  const [visibility, setVisibility] = useState('team') // 'team' | 'private'
  const [newTask, setNewTask] = useState('')
  const [assignMode, setAssignMode] = useState('none')
  const [otherAssignee, setOtherAssignee] = useState('')
  const [createdBySelection, setCreatedBySelection] = useState('')
  const [manualCreatedBy, setManualCreatedBy] = useState('')
  const createdBy = createdBySelection === OTHER_OPTION ? manualCreatedBy : createdBySelection
  const [priority, setPriority] = useState('normal')
  const [dueDate, setDueDate] = useState('')
  const [showAllCompleted, setShowAllCompleted] = useState(false)
  const [searchQuery, setSearchQuery] = useState('')
  const [priorityFilter, setPriorityFilter] = useState('all')
  const [visibleOpenCount, setVisibleOpenCount] = useState(10)

  const [editingTask, setEditingTask] = useState(null)
  const [editTitle, setEditTitle] = useState('')
  const [editAssigneeSelection, setEditAssigneeSelection] = useState('')
  const [manualEditAssignee, setManualEditAssignee] = useState('')
  const editAssignee = editAssigneeSelection === OTHER_OPTION ? manualEditAssignee : editAssigneeSelection
  const [editPriority, setEditPriority] = useState('normal')
  const [editDueDate, setEditDueDate] = useState('')
  const [savingEdit, setSavingEdit] = useState(false)

  const handleAddTask = () => {
    if (visibility === 'private') {
      if (!newTask.trim()) return
      onAddPrivateTask?.({
        title: newTask.trim(),
        priority,
        dueDate: dueDate || null,
      })
      setNewTask('')
      setPriority('normal')
      setDueDate('')
      return
    }

    if (!newTask.trim() || !createdBy.trim()) {
      return
    }

    const assignedTo =
      assignMode === 'other'
        ? otherAssignee.trim()
        : assignMode === 'none'
          ? null
          : assignMode

    if (assignMode === 'other' && !otherAssignee.trim()) {
      return
    }

    onAddTask({
      title: newTask.trim(),
      createdBy: createdBy.trim(),
      assignedTo,
      priority,
      dueDate: dueDate || null,
    })

    setNewTask('')
    setCreatedBySelection('')
    setManualCreatedBy('')
    setOtherAssignee('')
    setAssignMode('none')
    setPriority('normal')
    setDueDate('')
  }


  const handleStartEdit = (task) => {
    setEditingTask(task)
    setEditTitle(task.title || '')
    const currentAssignee = task.assigned_to || ''
    setEditAssigneeSelection(getEmployeeSelection(currentAssignee))
    setManualEditAssignee(getEmployeeSelection(currentAssignee) === OTHER_OPTION ? currentAssignee : '')
    setEditPriority(task.priority || 'normal')
    setEditDueDate(task.due_date || '')
  }

  const handleCancelEdit = () => {
    setEditingTask(null)
    setEditTitle('')
    setEditAssigneeSelection('')
    setManualEditAssignee('')
    setEditPriority('normal')
    setEditDueDate('')
    setSavingEdit(false)
  }

  const handleSaveEdit = async () => {
    if (!editingTask || !editTitle.trim() || savingEdit) return

    setSavingEdit(true)

    try {
      const saved = await onUpdateTask(editingTask.id, {
        title: editTitle.trim(),
        assignedTo: editAssignee.trim() || null,
        priority: editPriority,
        dueDate: editDueDate || null,
      })

      if (saved) {
        handleCancelEdit()
      }
    } finally {
      setSavingEdit(false)
    }
  }


  const handleToggleTask = (task) => {
    const action = task.completed ? 'reopen' : 'complete'
    const assignee = task.assigned_to
    const creator = task.created_by || task.createdBy

    const message =
      action === 'complete'
        ? assignee
          ? `Mark "${task.title}" as completed for ${assignee}?`
          : `Mark "${task.title}" as completed? Added by ${creator || 'Unknown'}.`
        : `Reopen "${task.title}"?`

    if (window.confirm(message)) {
      onToggleTask(task.id)
    }
  }

  const openTasks = tasks.filter((task) => !task.completed)
  const completedTasks = tasks
    .filter((task) => task.completed)
    .sort((a, b) => {
      const timeA = new Date(a.completed_at || a.created_at || 0).getTime()
      const timeB = new Date(b.completed_at || b.created_at || 0).getTime()
      return timeB - timeA
    })
  const overdueTasks = openTasks.filter(isTaskOverdue)

  const filteredOpenTasks = openTasks.filter((task) => {
    const query = searchQuery.trim().toLowerCase()
    const taskPriority = (task.priority || 'normal').toLowerCase()

    const matchesPriority =
      priorityFilter === 'all' || taskPriority === priorityFilter

    if (!matchesPriority) return false
    if (!query) return true

    const title = (task.title || '').toLowerCase()
    const author = (task.created_by || task.createdBy || '').toLowerCase()
    const assignee = (task.assigned_to || task.assignedTo || '').toLowerCase()
    const taskDueDate = (task.due_date || '').toLowerCase()
    const formattedDueDate = formatDueDate(task.due_date).toLowerCase()

    return (
      title.includes(query) ||
      author.includes(query) ||
      assignee.includes(query) ||
      taskPriority.includes(query) ||
      taskDueDate.includes(query) ||
      formattedDueDate.includes(query)
    )
  })

  const visibleOpenTasks = filteredOpenTasks.slice(0, visibleOpenCount)

  const visibleCompletedTasks = showAllCompleted
    ? completedTasks
    : completedTasks.slice(0, 5)

  return (
    <div className="tasks-screen">
      <header className="screen-header">
        <button
          type="button"
          className="back-button"
          onClick={onBack}
          aria-label="Go back"
        >
          <Icon name="back" size={20} />
        </button>

        <div>
          <span className="screen-eyebrow">SHIFT TASKS</span>
          <h1>Tasks</h1>
        </div>
      </header>

      <main className="tasks-content">
        <section className="tasks-intro">
          <h2>What needs to get done?</h2>
          <p>Keep track of tasks for the shop and the next shift.</p>
        </section>

        <section className="add-task-section">
          {isAuthorized && (
            <div className="task-visibility-toggle-group" role="radiogroup" aria-label="Task Visibility">
              <button
                type="button"
                role="radio"
                aria-checked={visibility === 'team'}
                className={`task-visibility-btn ${visibility === 'team' ? 'active' : ''}`}
                onClick={() => setVisibility('team')}
              >
                <Icon name="users" size={15} />
                <span>Team Task</span>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={visibility === 'private'}
                className={`task-visibility-btn ${visibility === 'private' ? 'active' : ''}`}
                onClick={() => setVisibility('private')}
              >
                <Icon name="lock" size={15} />
                <span>Private Task</span>
              </button>
            </div>
          )}

          {isAuthorized && visibility === 'private' && (
            <p className="visibility-helper-text">
              🔒 Personal to <strong>{profile?.name || 'Authorized Member'}</strong>. This task cannot be assigned to others and will not appear in the shared team task list.
            </p>
          )}

          <input
            type="text"
            value={newTask}
            onChange={(event) => setNewTask(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') handleAddTask()
            }}
            placeholder={visibility === 'private' ? "Add a private personal task..." : "Add a task..."}
            aria-label="New task"
          />

          {visibility === 'team' && (
            <>
              <div className="task-assignment">
                <label htmlFor="taskCreatedBy">Your name</label>
                <select
                  id="taskCreatedBy"
                  value={createdBySelection}
                  onChange={(event) => setCreatedBySelection(event.target.value)}
                >
                  <option value="">Select your name</option>
                  {EMPLOYEE_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
                  <option value={OTHER_OPTION}>Other (enter name)</option>
                </select>
                {createdBySelection === OTHER_OPTION && (
                  <input
                    type="text"
                    value={manualCreatedBy}
                    onChange={(event) => setManualCreatedBy(event.target.value)}
                    placeholder="Enter your name"
                    aria-label="Your name"
                    maxLength={60}
                  />
                )}
              </div>

              <div className="task-assignment">
                <label htmlFor="assignMode">Assign to</label>

                <select
                  id="assignMode"
                  value={assignMode}
                  onChange={(event) => setAssignMode(event.target.value)}
                >
                  <option value="none">Unassigned</option>
                  {EMPLOYEE_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
                  <option value="other">Other (enter name)</option>
                </select>

                {assignMode === 'other' && (
                  <input
                    type="text"
                    value={otherAssignee}
                    onChange={(event) => setOtherAssignee(event.target.value)}
                    placeholder="Enter assignee's name"
                    aria-label="Assignee's name"
                    maxLength={60}
                  />
                )}
              </div>
            </>
          )}

          <div className="task-planning-fields">
            <div className="task-priority-field">
              <label htmlFor="taskPriority">Priority</label>
              <select
                id="taskPriority"
                value={priority}
                onChange={(event) => setPriority(event.target.value)}
              >
                <option value="urgent">Urgent</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>

            <div className="task-due-date-field">
              <label htmlFor="taskDueDate">Due date (optional)</label>
              <input
                id="taskDueDate"
                type="date"
                value={dueDate}
                min={getTodayDate()}
                onChange={(event) => setDueDate(event.target.value)}
              />
            </div>
          </div>

          <button
            type="button"
            className="add-task-submit-button"
            onClick={handleAddTask}
            disabled={
              visibility === 'private'
                ? !newTask.trim()
                : !newTask.trim() ||
                  !createdBy.trim() ||
                  (assignMode === 'other' && !otherAssignee.trim())
            }
          >
            {visibility === 'private' ? 'Add Private Task' : 'Add'}
          </button>
        </section>

        <section className="task-section">
          <div className="task-section-heading">
            <h3>Open Tasks</h3>
            <span>{openTasks.length}</span>
          </div>

          {overdueTasks.length > 0 && (
            <p className="task-overdue-summary" role="status">
              {overdueTasks.length} overdue{' '}
              {overdueTasks.length === 1 ? 'task' : 'tasks'} need attention.
            </p>
          )}

          <div className="task-list">
            <div className="task-search-controls">
              <input
                type="search"
                className="task-search"
                value={searchQuery}
                onChange={(event) => {
                  setSearchQuery(event.target.value)
                  setVisibleOpenCount(10)
                }}
                placeholder="Search tasks or names..."
                aria-label="Search open tasks"
              />

              <select
                className="task-priority-filter"
                value={priorityFilter}
                onChange={(event) => {
                  setPriorityFilter(event.target.value)
                  setVisibleOpenCount(10)
                }}
                aria-label="Filter tasks by priority"
              >
                <option value="all">All priorities</option>
                <option value="urgent">Urgent</option>
                <option value="normal">Normal</option>
                <option value="low">Low</option>
              </select>
            </div>

            {openTasks.length === 0 ? (
              <div className="empty-tasks">
                <div className="empty-task-icon">
                  <Icon name="check" size={22} />
                </div>
                <p>Nothing needs to be done right now.</p>
              </div>
            ) : filteredOpenTasks.length === 0 ? (
              <div className="empty-tasks">
                <p>No tasks match your search.</p>
              </div>
            ) : (
              visibleOpenTasks.map((task) => {
                const overdue = isTaskOverdue(task)
                const taskPriority = task.priority || 'normal'


                return (
                  <div
                    className={`task-card-wrapper${overdue ? ' overdue' : ''}`}
                    key={task.id}
                  >
                    {editingTask?.id === task.id ? (
                      <div className="task-edit-form">
                        <label>
                          Task title
                          <input
                            type="text"
                            value={editTitle}
                            onChange={(event) => setEditTitle(event.target.value)}
                            maxLength={200}
                            autoFocus
                          />
                        </label>

                        <label>
                          Assigned to
                          <select
                            value={editAssigneeSelection}
                            onChange={(event) => setEditAssigneeSelection(event.target.value)}
                            aria-label="Assigned to"
                          >
                            <option value="">Unassigned</option>
                            {EMPLOYEE_NAMES.map((name) => <option key={name} value={name}>{name}</option>)}
                            <option value={OTHER_OPTION}>Other (enter name)</option>
                          </select>
                          {editAssigneeSelection === OTHER_OPTION && (
                            <input
                              type="text"
                              value={manualEditAssignee}
                              onChange={(event) => setManualEditAssignee(event.target.value)}
                              placeholder="Enter assignee's name"
                              maxLength={60}
                            />
                          )}
                        </label>

                        <label>
                          Priority
                          <select
                            value={editPriority}
                            onChange={(event) => setEditPriority(event.target.value)}
                          >
                            <option value="urgent">Urgent</option>
                            <option value="normal">Normal</option>
                            <option value="low">Low</option>
                          </select>
                        </label>

                        <label>
                          <span className="task-edit-label-header">
                            <span>Due date</span>
                            {editDueDate && (
                              <button
                                type="button"
                                className="task-edit-clear-date"
                                onClick={() => setEditDueDate('')}
                              >
                                Clear
                              </button>
                            )}
                          </span>
                          <input
                            type="date"
                            value={editDueDate}
                            min={editDueDate && editDueDate < getTodayDate() ? editDueDate : getTodayDate()}
                            onChange={(event) => setEditDueDate(event.target.value)}
                          />
                        </label>

                        <div className="task-edit-actions">
                          <button
                            type="button"
                            onClick={handleCancelEdit}
                            disabled={savingEdit}
                          >
                            Cancel
                          </button>
                          <button
                            type="button"
                            onClick={handleSaveEdit}
                            disabled={!editTitle.trim() || savingEdit}
                          >
                            {savingEdit ? 'Saving...' : 'Save changes'}
                          </button>
                        </div>
                      </div>
                    ) : (
                      <>
                        <button
                          type="button"
                          className={`task-card${overdue ? ' overdue' : ''}`}
                          onClick={() => handleToggleTask(task)}
                          aria-label={`Mark ${task.title} as completed`}
                        >
                          <span className="task-checkbox" />

                          <span className="task-details">
                            <span className="task-title">{task.title}</span>

                            {task.assigned_to && (
                              <span className="task-author">
                                Assigned to {task.assigned_to}
                              </span>
                            )}

                            {(task.created_by || task.createdBy) && (
                              <span className="task-author">
                                Added by {task.created_by || task.createdBy}
                              </span>
                            )}

                            <span className="task-planning-meta">
                              <span className={`task-priority-badge priority-${taskPriority}`}>
                                {taskPriority.charAt(0).toUpperCase() +
                                  taskPriority.slice(1)}
                              </span>

                              {task.due_date ? (
                                <span className={`task-due-date${overdue ? ' overdue' : ''}`}>
                                  {overdue ? 'Overdue · ' : 'Due · '}
                                  {formatDueDate(task.due_date)}
                                </span>
                              ) : (
                                <span className="task-no-due-date">No due date</span>
                              )}
                            </span>
                          </span>
                        </button>

                        <div className="task-card-actions">
                          <button
                            type="button"
                            className="task-edit-button"
                            onClick={() => handleStartEdit(task)}
                            aria-label={`Edit ${task.title}`}
                          >
                            <Icon name="edit" size={14} />
                            <span>Edit</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                )

              })
            )}
          </div>

          {filteredOpenTasks.length > visibleOpenCount && (
            <button
              type="button"
              className="completed-toggle"
              onClick={() => setVisibleOpenCount((count) => count + 10)}
            >
              Load 10 more
            </button>
          )}
        </section>

        {completedTasks.length > 0 && (
          <section className="task-section completed-section">
            <div className="task-section-heading">
              <h3>Completed</h3>
              <span>{completedTasks.length}</span>
            </div>

            <div className="completed-task-scroll">
              <div className="task-list">
                {visibleCompletedTasks.map((task) => (
                  <button
                    type="button"
                    className="task-card completed"
                    key={task.id}
                    onClick={() => handleToggleTask(task)}
                    aria-label={`Mark ${task.title} as incomplete`}
                  >
                    <span className="task-checkbox checked">
                      <Icon name="check" size={15} />
                    </span>

                    <span className="task-details">
                      <span className="task-title">{task.title}</span>
                      <span className="task-planning-meta">
                        <span
                          className={`task-priority-badge priority-${task.priority || 'normal'}`}
                        >
                          {(task.priority || 'normal').charAt(0).toUpperCase() +
                            (task.priority || 'normal').slice(1)}
                        </span>

                        {task.due_date && (
                          <span className="task-due-date">
                            Due · {formatDueDate(task.due_date)}
                          </span>
                        )}
                      </span>
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {completedTasks.length > 5 && (
              <button
                type="button"
                className="completed-toggle"
                onClick={() => setShowAllCompleted((current) => !current)}
              >
                {showAllCompleted ? 'Show fewer' : 'View all completed'}
              </button>
            )}
          </section>
        )}
      </main>
    </div>
  )
}

export default Tasks

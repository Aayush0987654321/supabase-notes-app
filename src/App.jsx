
import { useEffect, useState } from 'react'
import { supabase } from './supabase'

function App() {
  const [session, setSession] = useState(null)
  const [notes, setNotes] = useState([])
  const [content, setContent] = useState('')
  const [loading, setLoading] = useState(true)
  const [message, setMessage] = useState('')

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session)
      setLoading(false)
    })

    const { data: listener } = supabase.auth.onAuthStateChange(
      (_event, newSession) => {
        setSession(newSession)
      }
    )

    return () => listener.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchNotes()
    else setNotes([])
  }, [session])

  async function fetchNotes() {
    const { data, error } = await supabase
      .from('notes')
      .select('*')
      .order('created_at', { ascending: false })

    if (error) setMessage(error.message)
    else setNotes(data)
  }

  async function addNote(e) {
    e.preventDefault()

    if (!content.trim()) return

    const { error } = await supabase.from('notes').insert({
      content: content.trim(),
      user_id: session.user.id,
    })

    if (error) {
      setMessage(error.message)
    } else {
      setContent('')
      setMessage('')
      fetchNotes()
    }
  }

  async function deleteNote(id) {
    const { error } = await supabase
      .from('notes')
      .delete()
      .eq('id', id)

    if (error) setMessage(error.message)
    else fetchNotes()
  }

  async function logout() {
    const { error } = await supabase.auth.signOut()
    if (error) setMessage(error.message)
  }

  if (loading) return <h2>Loading...</h2>

  if (!session) return <AuthScreen />

  return (
    <div style={styles.container}>
      <div style={styles.header}>
        <h1>📝 My Notes</h1>
        <button onClick={logout} style={styles.logout}>Logout</button>
      </div>

      <p style={styles.welcome}>
        Welcome, {session.user.email}!
      </p>

      <form onSubmit={addNote} style={styles.form}>
        <textarea
          placeholder="Write your note here..."
          value={content}
          onChange={(e) => setContent(e.target.value)}
          style={styles.textarea}
        />
        <button type="submit" style={styles.addButton}>
          Add Note
        </button>
      </form>

      {message && <p style={styles.message}>{message}</p>}

      <h2 style={styles.heading}>Your Saved Notes</h2>

      {notes.length === 0 ? (
        <p style={styles.empty}>No notes yet. Add your first note!</p>
      ) : (
        notes.map((note) => (
          <div key={note.id} style={styles.note}>
            <p>{note.content}</p>
            <button
              onClick={() => deleteNote(note.id)}
              style={styles.deleteButton}
            >
              Delete
            </button>
          </div>
        ))
      )}
    </div>
  )
}

function AuthScreen() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [isLogin, setIsLogin] = useState(true)
  const [message, setMessage] = useState('')
  const [loading, setLoading] = useState(false)

  async function handleAuth(e) {
    e.preventDefault()
    setLoading(true)
    setMessage('')

    try {
      const { error } = isLogin
        ? await supabase.auth.signInWithPassword({ email, password })
        : await supabase.auth.signUp({ email, password })

      if (error) throw error

      setMessage(
        isLogin
          ? 'Login successful!'
          : 'Account created! Check your email to confirm.'
      )
    } catch (error) {
      setMessage(error.message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <div style={styles.container}>
      <div style={styles.card}>
        <h1 style={{ color: '#111' }}>📝 Notes App</h1>
        <p style={{ color: '#333' }}>
          {isLogin ? 'Welcome back!' : 'Create your account'}
        </p>

        <form onSubmit={handleAuth}>
          <input
            type="email"
            placeholder="Email address"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            style={styles.input}
          />

          <input
            type="password"
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            minLength={6}
            required
            style={styles.input}
          />

          <button type="submit" disabled={loading} style={styles.addButton}>
            {loading ? 'Please wait...' : isLogin ? 'Login' : 'Sign Up'}
          </button>
        </form>

        {message && <p style={styles.message}>{message}</p>}

        <p style={{ color: '#333' }}>
          {isLogin ? "Don't have an account?" : 'Already have an account?'}
          <button
            onClick={() => {
              setIsLogin(!isLogin)
              setMessage('')
            }}
            style={styles.switch}
          >
            {isLogin ? 'Sign Up' : 'Login'}
          </button>
        </p>
      </div>
    </div>
  )
}

const styles = {
  container: {
    minHeight: '100vh',
    padding: '30px',
    boxSizing: 'border-box',
    background: '#f1edff',
    fontFamily: 'Arial, sans-serif',
    color: '#222',
  },
  card: {
    background: 'white',
    padding: '35px',
    borderRadius: '15px',
    width: '340px',
    maxWidth: '100%',
    margin: '100px auto',
    boxSizing: 'border-box',
    textAlign: 'center',
    boxShadow: '0 5px 20px rgba(0,0,0,0.1)',
    color: '#222',
  },
  header: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '15px',
  },
  welcome: {
    color: '#444',
    marginBottom: '25px',
  },
  form: {
    display: 'flex',
    flexDirection: 'column',
    gap: '12px',
    maxWidth: '600px',
  },
  textarea: {
    width: '100%',
    minHeight: '100px',
    padding: '15px',
    boxSizing: 'border-box',
    border: '1px solid #ccc',
    borderRadius: '8px',
    fontSize: '16px',
  },
  input: {
    width: '100%',
    padding: '12px',
    margin: '10px 0',
    boxSizing: 'border-box',
    border: '1px solid #ddd',
    borderRadius: '7px',
  },
  addButton: {
    padding: '12px 20px',
    background: '#6c4ce4',
    color: 'white',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
  },
  logout: {
    padding: '10px 18px',
    background: '#333',
    color: 'white',
    border: 'none',
    borderRadius: '7px',
    cursor: 'pointer',
  },
  deleteButton: {
    padding: '8px 15px',
    background: '#e74c3c',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
  },
  note: {
    background: 'white',
    padding: '15px',
    marginTop: '15px',
    borderRadius: '10px',
    boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: '15px',
    flexWrap: 'wrap',
  },
  heading: {
    marginTop: '30px',
    color: '#222',
  },
  empty: {
    color: '#666',
  },
  message: {
    color: '#b42318',
    fontSize: '14px',
  },
  switch: {
    background: 'none',
    border: 'none',
    color: '#6c4ce4',
    cursor: 'pointer',
    marginLeft: '5px',
  },
}

export default App

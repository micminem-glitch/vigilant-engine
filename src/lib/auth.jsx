import { createContext, useContext, useEffect, useState } from 'react'
import { supabase } from './supabase.js'
const Ctx = createContext(null)
export const useAuth = () => useContext(Ctx)

export function AuthProvider({ children }) {
  const [session, setSession] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => { setSession(data.session); if (!data.session) setLoading(false) })
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => { setSession(s); if (!s) { setProfile(null); setLoading(false) } })
    return () => sub.subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!session) return
    supabase.from('profiles').select('*').eq('id', session.user.id).single()
      .then(({ data }) => { setProfile(data); setLoading(false) })
  }, [session])

  // Signs in, then checks the account is approved and has the role chosen on the login screen.
  async function signIn(email, password, role) {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) return 'Email or password is incorrect.'
    const { data: p } = await supabase.from('profiles').select('role, status').eq('id', data.user.id).single()
    if (p?.status === 'pending') { await supabase.auth.signOut(); return 'Your account is waiting for approval by an admin.' }
    if (p?.status === 'rejected') { await supabase.auth.signOut(); return 'This account request was declined. Contact the school office.' }
    if (!p || p.role !== role) { await supabase.auth.signOut(); return `This account is not a ${role} account.` }
    return null
  }
  // Creates a pending account. It cannot see any data until an admin approves it.
  async function signUp(name, email, password, role) {
    const { error } = await supabase.auth.signUp({ email, password, options: { data: { full_name: name, requested_role: role } } })
    if (error) return error.message
    await supabase.auth.signOut()
    return null
  }
  const signOut = () => supabase.auth.signOut()
  return <Ctx.Provider value={{ session, profile, loading, signIn, signUp, signOut }}>{children}</Ctx.Provider>
}

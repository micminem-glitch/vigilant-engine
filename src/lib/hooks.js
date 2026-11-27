import { useEffect, useState } from 'react'
import { supabase } from './supabase.js'
// Names and roles of everyone active (works for every signed-in role).
export function useDirectory() {
  const [d, setD] = useState([])
  useEffect(() => { supabase.rpc('directory').then(({ data }) => setD(data || [])) }, [])
  return d
}
export function useList(table, order = 'name') {
  const [rows, setRows] = useState([])
  const load = () => supabase.from(table).select('*').order(order).then(({ data }) => setRows(data || []))
  useEffect(() => { load() }, [])
  return [rows, load]
}

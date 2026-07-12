import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://yxwkxxbsbtdmhnreskil.supabase.co'
const SUPABASE_KEY = 'sb_publishable_X_gL54rhAf0GCyYM7JavtQ_jA9sRpcN'

export const supabase = createClient(SUPABASE_URL, SUPABASE_KEY)

export const db = {
  // ── AUTH ──
  async login(phone, password) {
    const { data, error } = await supabase
      .from('app_users')
      .select('*')
      .eq('phone', phone)
      .eq('password_hash', password)
      .single()
    if (error || !data) return null
    await supabase.from('app_users').update({ online: true, last_login: new Date().toISOString() }).eq('id', data.id)
    return { ...data, repliesCount: data.replies_count }
  },
  async logout(id) {
    await supabase.from('app_users').update({ online: false }).eq('id', id)
  },
  async getUsers() {
    const { data } = await supabase.from('app_users').select('*').order('created_at')
    return (data || []).map(u => ({ ...u, repliesCount: u.replies_count }))
  },
  async addUser(user) {
    const { error } = await supabase.from('app_users').insert([{
      id: user.id, name: user.name, phone: user.phone,
      password_hash: user.password, role: user.role,
      color: user.color || '#4F6EF7', permissions: user.permissions || [],
      avatar: user.avatar || '', note: user.note || '',
    }])
    return !error
  },
  async updateUser(id, changes) {
    const mapped = {}
    if (changes.name !== undefined) mapped.name = changes.name
    if (changes.phone !== undefined) mapped.phone = changes.phone
    if (changes.password !== undefined) mapped.password_hash = changes.password
    if (changes.role !== undefined) mapped.role = changes.role
    if (changes.permissions !== undefined) mapped.permissions = changes.permissions
    if (changes.color !== undefined) mapped.color = changes.color
    if (changes.note !== undefined) mapped.note = changes.note
    if (changes.online !== undefined) mapped.online = changes.online
    if (changes.repliesCount !== undefined) mapped.replies_count = changes.repliesCount
    const { error } = await supabase.from('app_users').update(mapped).eq('id', id)
    return !error
  },
  async deleteUser(id) {
    const { error } = await supabase.from('app_users').delete().eq('id', id)
    return !error
  },

  // ── MEMBERS ──
  async getMembers() {
    const { data } = await supabase.from('members').select('*').order('created_at', { ascending: false })
    return (data || []).map(m => ({
      ...m, courseType: m.course_type, joinMonth: m.join_month, joinYear: m.join_year,
      targetWeight: m.target_weight, medicalConditions: m.medical_conditions || [],
      bloodGroup: m.blood_group, activityLevel: m.activity_level, dietGoal: m.diet_goal,
      paymentScreenshot: m.payment_screenshot, paymentHistory: m.payment_history || [],
      notes: m.notes || [], pl: m.platform,
    }))
  },
  async addMember(m) {
    const { error } = await supabase.from('members').insert([{
      id: m.id, code: m.code, name: m.name, phone: m.phone,
      district: m.district || '', area: m.area || '', gender: m.gender || '',
      age: parseInt(m.age) || 0, course_type: m.courseType, fee: parseInt(m.fee) || 510,
      paid: false, join_month: m.joinMonth, join_year: parseInt(m.joinYear) || 2026,
      platform: m.platform || 'whatsapp', avatar: m.avatar || '', note: m.note || '',
      weight: parseFloat(m.weight) || null, target_weight: parseFloat(m.targetWeight) || null,
      height: parseFloat(m.height) || null, medical_conditions: m.medicalConditions || [],
      blood_group: m.bloodGroup || '', activity_level: m.activityLevel || '',
      diet_goal: m.dietGoal || '', payment_screenshot: null,
      payment_history: [], notes: [],
    }])
    if (error) console.error('addMember:', error)
    return !error
  },
  async updateMember(id, changes) {
    const mapped = {}
    const fieldMap = {
      paid:'paid', fee:'fee', note:'note', notes:'notes',
      paymentHistory:'payment_history', paymentScreenshot:'payment_screenshot',
      weight:'weight', targetWeight:'target_weight', height:'height',
      name:'name', phone:'phone', district:'district', area:'area',
      courseType:'course_type', medicalConditions:'medical_conditions',
      gender:'gender', age:'age', bloodGroup:'blood_group',
      activityLevel:'activity_level', dietGoal:'diet_goal',
      joinMonth:'join_month', joinYear:'join_year',
    }
    Object.keys(changes).forEach(k => { if(fieldMap[k]) mapped[fieldMap[k]] = changes[k] })
    if(Object.keys(mapped).length === 0) return
    const { error } = await supabase.from('members').update(mapped).eq('id', id)
    if (error) console.error('updateMember:', error)
  },
  async deleteMember(id) {
    await supabase.from('members').delete().eq('id', id)
  },

  // ── MESSAGES ──
  async getMessages() {
    const { data } = await supabase.from('messages').select('*').order('time', { ascending: false }).limit(200)
    return (data || []).map(m => ({ ...m, pl: m.platform, isPersonal: m.is_personal, aiMode: m.ai_mode, replies: m.replies || [] }))
  },
  async addMessage(msg) {
    const { error } = await supabase.from('messages').insert([{
      id: msg.id, platform: msg.pl || msg.platform, type: msg.type,
      sender: msg.sender, phone: msg.phone || '',
      is_personal: msg.isPersonal || false, avatar: msg.avatar || '',
      text: msg.text, time: msg.time, status: 'pending',
      assigned: null, replies: [], ai_mode: false,
    }])
    if (error) console.error('addMessage:', error)
  },
  async updateMessage(id, changes) {
    const mapped = {}
    if (changes.status !== undefined) mapped.status = changes.status
    if (changes.assigned !== undefined) mapped.assigned = changes.assigned
    if (changes.replies !== undefined) mapped.replies = changes.replies
    if (changes.aiMode !== undefined) mapped.ai_mode = changes.aiMode
    await supabase.from('messages').update(mapped).eq('id', id)
  },

  // ── EXPENSES ──
  async getExpenses() {
    const { data } = await supabase.from('expenses').select('*').order('date', { ascending: false })
    return (data || []).map(e => ({ ...e, addedBy: e.added_by }))
  },
  async addExpense(exp) {
    await supabase.from('expenses').insert([{
      id: exp.id, category: exp.category, amount: exp.amount,
      note: exp.note || '', date: exp.date, added_by: exp.addedBy,
    }])
  },
  async deleteExpense(id) {
    await supabase.from('expenses').delete().eq('id', id)
  },

  // ── EXPENSE CATEGORIES ──
  async getExpCats() {
    const { data } = await supabase.from('expense_categories').select('name').order('created_at')
    return (data || []).map(c => c.name)
  },
  async addExpCat(name) {
    await supabase.from('expense_categories').insert([{ id: `ec${Date.now()}`, name }])
  },

  // ── WA TEMPLATES ──
  async getTemplates() {
    const { data } = await supabase.from('wa_templates').select('*').order('created_at')
    return data || []
  },
  async addTemplate(t) {
    await supabase.from('wa_templates').insert([{ id: `t${Date.now()}`, name: t.name, body: t.body }])
  },
  async deleteTemplate(id) {
    await supabase.from('wa_templates').delete().eq('id', id)
  },

  // ── LOGS ──
  async addLog(log) {
    await supabase.from('activity_logs').insert([{
      id: `log${Date.now()}${Math.random()}`,
      moderator_id: log.modId, moderator_name: log.modName,
      is_ai: log.isAI || false, platform: log.platform,
      sender: log.sender, reply_text: log.text,
      message_id: log.msgId, time: log.time,
    }])
  },
  async getLogs() {
    const { data } = await supabase.from('activity_logs').select('*').order('time', { ascending: false }).limit(300)
    return data || []
  },

  // ── REALTIME ──
  subscribeMessages(callback) {
    return supabase.channel('messages-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, callback)
      .subscribe()
  },
  subscribeMembers(callback) {
    return supabase.channel('members-changes')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'members' }, callback)
      .subscribe()
  },
}

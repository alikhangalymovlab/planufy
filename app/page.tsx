'use client'

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Badge } from "@/components/ui/badge"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"

type Assignment = {
  id: number
  title: string
  priority: string
  deadline: string
  weight: number
  user_id: string
}

export default function Home() {
  const [session, setSession] = useState<any>(null)
  
  // Авторизация
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authLoading, setAuthLoading] = useState(false)

  // Форма
  const [title, setTitle] = useState("")
  const [priority, setPriority] = useState("")
  const [deadline, setDeadline] = useState("")
  const [weight, setWeight] = useState("10") // По умолчанию 10%
  const [loading, setLoading] = useState(false)
  const [assignments, setAssignments] = useState<Assignment[]>([])

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) fetchAssignments()
  }, [session])

  // --- АВТОРИЗАЦИЯ ---
  const handleSignUp = async () => {
    setAuthLoading(true)
    const { error } = await supabase.auth.signUp({ email, password })
    setAuthLoading(false)
    if (error) alert("Қате: " + error.message)
    else alert("Сәтті тіркелдіңіз!")
  }

  const handleLogin = async () => {
    setAuthLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setAuthLoading(false)
    if (error) alert("Қате: " + error.message)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setAssignments([])
  }

  // --- УМНЫЙ АЛГОРИТМ ---
  const fetchAssignments = async () => {
    const { data, error } = await supabase.from('assignments').select('*')
    if (error) {
      console.error("Қате:", error)
      return
    }

    if (data) {
      const today = new Date().getTime()

      const sortedData = data.sort((a, b) => {
        // Считаем дни до дедлайна (минимум 1 день, чтобы избежать деления на ноль)
        const daysLeftA = Math.max(1, (new Date(a.deadline).getTime() - today) / (1000 * 3600 * 24))
        const daysLeftB = Math.max(1, (new Date(b.deadline).getTime() - today) / (1000 * 3600 * 24))

        // Считаем срочность (Urgency Score = Вес / Дни)
        const urgencyA = a.weight / daysLeftA
        const urgencyB = b.weight / daysLeftB

        // Сортируем по убыванию срочности (самые горящие сверху)
        return urgencyB - urgencyA
      })
      setAssignments(sortedData)
    }
  }

  const handleSubmit = async () => {
    if (!title || !priority || !deadline || !weight) {
      alert("Барлық өрістерді толтырыңыз!")
      return
    }
    
    setLoading(true)
    const { error } = await supabase.from('assignments').insert([{ 
      title, 
      priority, 
      deadline, 
      weight: parseInt(weight) 
    }])
    setLoading(false)
    
    if (error) {
      alert("Қате орын алды: " + error.message)
    } else {
      alert("Тапсырма сәтті қосылды!")
      setTitle("")
      setPriority("")
      setDeadline("")
      setWeight("10")
      fetchAssignments()
    }
  }
  const handleDelete = async (id: number) => {
    // 1. Сразу убираем из интерфейса для мгновенного отклика (Оптимистичный UI)
    setAssignments(assignments.filter((a) => a.id !== id))

    // 2. Удаляем из базы данных Supabase
    const { error } = await supabase.from('assignments').delete().eq('id', id)
    
    if (error) {
      alert("Қате орын алды: " + error.message)
      fetchAssignments() // Если ошибка, возвращаем всё как было
    }
  }

  const getBadgeStyle = (priority: string) => {
    switch (priority) {
      case 'final': return "bg-red-500 hover:bg-red-600 text-white"
      case 'midterm': return "bg-orange-500 hover:bg-orange-600 text-white"
      case 'quiz': return "bg-yellow-500 hover:bg-yellow-600 text-white"
      case 'homework': return "bg-green-500 hover:bg-green-600 text-white"
      default: return "bg-slate-500 text-white"
    }
  }

  if (!session) {
    return (
      <main className="flex min-h-screen flex-col items-center justify-center p-4 bg-slate-50">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-slate-900 mb-2">PlaNUfy</h1>
          <p className="text-slate-600">Жүйеге кіріңіз немесе тіркеліңіз</p>
        </div>
        <Card className="w-full max-w-md">
          <CardContent className="space-y-4 pt-6">
            <div className="space-y-2">
              <Label htmlFor="email">Пошта</Label>
              <Input id="email" type="email" placeholder="student@nu.edu.kz" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Құпиясөз</Label>
              <Input id="password" type="password" placeholder="Кем дегенде 6 таңба" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="flex gap-2 pt-2">
              <Button variant="outline" className="flex-1" onClick={handleSignUp} disabled={authLoading}>Тіркелу</Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleLogin} disabled={authLoading}>Кіру</Button>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-8 bg-slate-50">
      <div className="flex justify-between items-center w-full max-w-5xl mb-10">
        <div>
          <h1 className="text-4xl font-bold text-slate-900 mb-1">PlaNUfy</h1>
          <p className="text-slate-600">Сәлем, {session.user.email}</p>
        </div>
        <Button variant="destructive" onClick={handleLogout}>Шығу</Button>
      </div>

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-5xl">
        <div className="w-full md:w-1/3">
          <Card>
            <CardHeader>
              <CardTitle>Жаңа тапсырма</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Пәннің атауы</Label>
                <Input id="title" value={title} onChange={(e) => setTitle(e.target.value)} />
              </div>
              
              <div className="flex gap-4">
                <div className="space-y-2 flex-1">
                  <Label>Тапсырма түрі</Label>
                  <Select onValueChange={setPriority} value={priority}>
                    <SelectTrigger><SelectValue placeholder="Таңдаңыз" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="final">Final</SelectItem>
                      <SelectItem value="midterm">Midterm</SelectItem>
                      <SelectItem value="quiz">Quiz</SelectItem>
                      <SelectItem value="homework">Homework</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2 w-24">
                  <Label htmlFor="weight">Салмағы (%)</Label>
                  <Input id="weight" type="number" min="1" max="100" value={weight} onChange={(e) => setWeight(e.target.value)} />
                </div>
              </div>

              <div className="space-y-2">
                <Label htmlFor="deadline">Тапсыру күні</Label>
                <Input id="deadline" type="date" value={deadline} onChange={(e) => setDeadline(e.target.value)} />
              </div>
              <Button className="w-full text-white bg-blue-600" onClick={handleSubmit} disabled={loading}>
                {loading ? "Күте тұрыңыз..." : "Қосу"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="w-full md:w-2/3 space-y-4">
          <h2 className="text-2xl font-bold text-slate-800 border-b pb-2">Менің жоспарым (Ақылды сұрыптау)</h2>
          {assignments.length === 0 ? (
            <p className="text-slate-500 italic">Тапсырмалар жоқ.</p>
          ) : (
            <div className="grid gap-3">
              {assignments.map((a) => (
                <Card key={a.id} className="flex flex-row items-center justify-between p-4 shadow-sm border-l-4 border-l-blue-500">
                  <div className="flex-1">
                    <div className="flex items-center gap-2 mb-1">
                      <h3 className="font-semibold text-lg text-slate-900">{a.title}</h3>
                      <span className="text-xs font-bold text-slate-400 bg-slate-100 px-2 py-0.5 rounded">{a.weight}%</span>
                    </div>
                    <p className="text-sm text-slate-500">Дедлайн: {a.deadline}</p>
                  </div>
                  
                  <div className="flex flex-col items-end gap-2 sm:flex-row sm:items-center">
                    <Badge className={`px-3 py-1 ${getBadgeStyle(a.priority)} uppercase tracking-wider text-xs`}>
                      {a.priority}
                    </Badge>
                    <Button 
                      variant="outline" 
                      size="sm" 
                      className="border-green-500 text-green-600 hover:bg-green-50 hover:text-green-700"
                      onClick={() => handleDelete(a.id)}
                    >
                      ✓ Орындалды
                    </Button>
                  </div>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
'use client'

import { useState, useEffect } from "react"
import { supabase } from "@/lib/supabaseClient"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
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
}

export default function Home() {
  // Сессия пользователя
  const [session, setSession] = useState<any>(null)
  
  // Состояния для авторизации
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authLoading, setAuthLoading] = useState(false)

  // Состояния для планировщика
  const [title, setTitle] = useState("")
  const [priority, setPriority] = useState("")
  const [deadline, setDeadline] = useState("")
  const [loading, setLoading] = useState(false)
  const [assignments, setAssignments] = useState<Assignment[]>([])

  // Проверка сессии при загрузке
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

  // Загрузка заданий (если есть сессия)
  useEffect(() => {
    if (session) {
      fetchAssignments()
    }
  }, [session])

  // --- ФУНКЦИИ АВТОРИЗАЦИИ ---
  const handleSignUp = async () => {
    setAuthLoading(true)
    const { error } = await supabase.auth.signUp({ email, password })
    setAuthLoading(false)
    if (error) alert("Қате: " + error.message)
    else alert("Сәтті тіркелдіңіз!") // Успешно зарегистрировались
  }

  const handleLogin = async () => {
    setAuthLoading(true)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    setAuthLoading(false)
    if (error) alert("Қате: " + error.message)
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setAssignments([]) // Очищаем экран после выхода
  }

  // --- ФУНКЦИИ ПЛАНИРОВЩИКА ---
  const fetchAssignments = async () => {
    const { data, error } = await supabase.from('assignments').select('*')
    if (error) {
      console.error("Қате:", error)
      return
    }
    if (data) {
      const priorityWeights: Record<string, number> = { final: 4, midterm: 3, quiz: 2, homework: 1 }
      const sortedData = data.sort((a, b) => {
        if (priorityWeights[b.priority] !== priorityWeights[a.priority]) {
          return priorityWeights[b.priority] - priorityWeights[a.priority]
        }
        return new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
      })
      setAssignments(sortedData)
    }
  }

  const handleSubmit = async () => {
    if (!title || !priority || !deadline) {
      alert("Барлық өрістерді толтырыңыз!")
      return
    }
    setLoading(true)
    const { error } = await supabase.from('assignments').insert([{ title, priority, deadline }])
    setLoading(false)
    
    if (error) {
      alert("Қате орын алды: " + error.message)
    } else {
      alert("Тапсырма сәтті қосылды!")
      setTitle("")
      setPriority("")
      setDeadline("")
      fetchAssignments()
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

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'final': return "Final"
      case 'midterm': return "Midterm"
      case 'quiz': return "Quiz"
      case 'homework': return "Homework"
      default: return priority
    }
  }

  // --- ЭКРАН АВТОРИЗАЦИИ (Если нет сессии) ---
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
              <Button variant="outline" className="flex-1" onClick={handleSignUp} disabled={authLoading}>
                Тіркелу
              </Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleLogin} disabled={authLoading}>
               Кіру
               </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  // --- ГЛАВНЫЙ ЭКРАН (Если пользователь вошел) ---
  return (
    <main className="flex min-h-screen flex-col items-center p-8 bg-slate-50">
      
      {/* Шапка с кнопкой выхода */}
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
              <div className="space-y-2">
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
          <h2 className="text-2xl font-bold text-slate-800 border-b pb-2">Менің жоспарым</h2>
          {assignments.length === 0 ? (
            <p className="text-slate-500 italic">Тапсырмалар жоқ.</p>
          ) : (
            <div className="grid gap-3">
              {assignments.map((a) => (
                <Card key={a.id} className="flex flex-row items-center justify-between p-4 shadow-sm">
                  <div>
                    <h3 className="font-semibold text-lg text-slate-900">{a.title}</h3>
                    <p className="text-sm text-slate-500">{a.deadline}</p>
                  </div>
                  <Badge className={`px-3 py-1 ${getBadgeStyle(a.priority)}`}>{getPriorityLabel(a.priority)}</Badge>
                </Card>
              ))}
            </div>
          )}
        </div>
      </div>
    </main>
  )
}
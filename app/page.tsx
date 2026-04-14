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
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

type Assignment = {
  id: number
  title: string
  priority: string
  deadline: string
  weight: number
}

type Course = {
  id: string
  name: string
}

export default function Home() {
  const [session, setSession] = useState<any>(null)
  
  // Авторизация
  const [email, setEmail] = useState("")
  const [password, setPassword] = useState("")
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState("") // ДОБАВЛЕНО: Состояние для ошибки авторизации

  // Данные
  const [assignments, setAssignments] = useState<Assignment[]>([])
  const [availableCourses, setAvailableCourses] = useState<Course[]>([])
  const [selectedCourseId, setSelectedCourseId] = useState<string>("")
  
  // Состояния формы
  const [title, setTitle] = useState("")
  const [priority, setPriority] = useState("")
  const [deadline, setDeadline] = useState("")
  const [weight, setWeight] = useState("10")
  const [loading, setLoading] = useState(false)

  // Модалка для Pro
  const [isProModalOpen, setIsProModalOpen] = useState(false)
  const [isPro, setIsPro] = useState(false) 

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session)
    })

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (session) {
      fetchAssignments()
      fetchCourses()
    }
  }, [session])

  const fetchCourses = async () => {
    const { data } = await supabase.from('courses').select('*')
    if (data) setAvailableCourses(data)
  }

  const fetchAssignments = async () => {
    const { data, error } = await supabase.from('assignments').select('*')
    if (data) {
      const today = new Date().getTime()
      const sortedData = data.sort((a, b) => {
        const daysA = Math.max(1, (new Date(a.deadline).getTime() - today) / (1000 * 3600 * 24))
        const daysB = Math.max(1, (new Date(b.deadline).getTime() - today) / (1000 * 3600 * 24))
        return (b.weight / daysB) - (a.weight / daysA)
      })
      setAssignments(sortedData)
    }
  }

  // ДОБАВЛЕНО: Нормальные функции для входа и регистрации с отловом ошибок
  const handleLogin = async () => {
    setAuthLoading(true)
    setAuthError("")
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) setAuthError("Қате: " + error.message)
    setAuthLoading(false)
  }

  const handleSignUp = async () => {
    setAuthLoading(true)
    setAuthError("")
    const { error } = await supabase.auth.signUp({ email, password })
    if (error) {
      setAuthError("Қате: " + error.message)
    } else {
      alert("Сәтті тіркелдіңіз! (Егер пошта растауын қосқан болсаңыз, поштаңызды тексеріңіз)")
    }
    setAuthLoading(false)
  }

  const handleImportClick = () => {
    if (!isPro) {
      setIsProModalOpen(true)
    } else {
      alert("Импорт курсы іске қосылды!")
    }
  }

  const handleDelete = async (id: number) => {
    setAssignments(assignments.filter((a) => a.id !== id))
    await supabase.from('assignments').delete().eq('id', id)
  }

  const handleSubmit = async () => {
    if (!title || !priority || !deadline || !weight) {
      alert("Барлық өрістерді толтырыңыз!")
      return
    }
    setLoading(true)
    await supabase.from('assignments').insert([{ title, priority, deadline, weight: parseInt(weight) }])
    setLoading(false)
    setTitle(""); setPriority(""); setDeadline(""); setWeight("10")
    fetchAssignments()
  }

  const handleLogout = async () => {
    await supabase.auth.signOut()
    setAssignments([])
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

  const renderSmartAdvice = () => {
    if (assignments.length === 0) return null
    const mostUrgent = assignments[0]
    const heaviest = [...assignments].sort((a, b) => b.weight - a.weight)[0]
    
    const today = new Date().getTime()
    const daysLeft = Math.ceil((new Date(mostUrgent.deadline).getTime() - today) / (1000 * 3600 * 24))

    return (
      <Card className="mb-4 bg-gradient-to-r from-blue-50 to-indigo-50 border-indigo-200 shadow-sm">
        <CardContent className="p-4 flex items-start gap-3">
          <span className="text-2xl">💡</span>
          <div className="text-sm md:text-base text-indigo-900 leading-relaxed">
            <p>
              <strong>Ақылды кеңес:</strong> Қазіргі басты назарыңды <strong>{mostUrgent.title}</strong> тапсырмасына аудар (дедлайнға дейін {daysLeft > 0 ? daysLeft + ' күн қалды' : 'уақыт аз қалды'}).
            </p>
            {heaviest.id !== mostUrgent.id && (
              <p className="mt-1">
                Сонымен қатар, жалпы бағаға ең көп әсер ететін <strong>{heaviest.title}</strong> ({heaviest.weight}%) тапсырмасына да қазірден бастап дайындала бергенің жөн.
              </p>
            )}
            {heaviest.id === mostUrgent.id && (
              <p className="mt-1">
                Бұл тапсырма сенің бағаңның {mostUrgent.weight}% құрайды, оны бірінші кезекте жабу өте маңызды!
              </p>
            )}
          </div>
        </CardContent>
      </Card>
    )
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
            
            {/* ДОБАВЛЕНО: Блок для вывода текста ошибки */}
            {authError && (
              <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-sm rounded-md">
                {authError}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="email">Пошта</Label>
              <Input id="email" type="email" placeholder="student@nu.edu.kz" value={email} onChange={(e) => setEmail(e.target.value)} />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Құпиясөз</Label>
              <Input id="password" type="password" placeholder="Кем дегенде 6 таңба" value={password} onChange={(e) => setPassword(e.target.value)} />
            </div>
            <div className="flex gap-2 pt-2">
              {/* ДОБАВЛЕНО: Используем новые функции handleSignUp и handleLogin */}
              <Button variant="outline" className="flex-1" onClick={handleSignUp} disabled={authLoading}>
                {authLoading ? "Күте тұрыңыз..." : "Тіркелу"}
              </Button>
              <Button className="flex-1 bg-blue-600 hover:bg-blue-700 text-white" onClick={handleLogin} disabled={authLoading}>
                {authLoading ? "Күте тұрыңыз..." : "Кіру"}
              </Button>
            </div>
          </CardContent>
        </Card>
      </main>
    )
  }

  return (
    <main className="flex min-h-screen flex-col items-center p-4 md:p-8 bg-slate-50">
      <div className="flex justify-between items-center w-full max-w-5xl mb-8">
        <h1 className="text-3xl font-bold text-slate-900">PlaNUfy</h1>
        <Button variant="destructive" onClick={handleLogout}>Шығу</Button>
      </div>

      <div className="flex flex-col md:flex-row gap-8 w-full max-w-5xl">
        <div className="w-full md:w-1/3 space-y-6">
          
          <Card className="border-2 border-amber-400 bg-amber-50">
            <CardHeader className="pb-2">
              <CardTitle className="text-amber-800 flex items-center gap-2">
                ⭐ PlaNUfy PRO
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <p className="text-xs text-amber-700">Курсты таңдаңыз, барлық дедлайндар автоматты түрде қосылады.</p>
              <Select onValueChange={setSelectedCourseId}>
                <SelectTrigger><SelectValue placeholder="Курсты таңдау" /></SelectTrigger>
                <SelectContent>
                  {availableCourses.map(course => (
                    <SelectItem key={course.id} value={course.id}>{course.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
              <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white font-semibold" onClick={handleImportClick}>
                Магиялық импорт
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader><CardTitle>Жаңа тапсырма</CardTitle></CardHeader>
            <CardContent className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="title">Пәннің атауы</Label>
                <Input id="title" placeholder="Мәселен: Calculus" value={title} onChange={(e) => setTitle(e.target.value)} />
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
              <Button className="w-full bg-blue-600 text-white hover:bg-blue-700" onClick={handleSubmit} disabled={loading}>
                {loading ? "Күте тұрыңыз..." : "Қосу"}
              </Button>
            </CardContent>
          </Card>
        </div>

        <div className="w-full md:w-2/3 space-y-4">
          <h2 className="text-2xl font-bold text-slate-800 border-b pb-2">Менің жоспарым</h2>
          {renderSmartAdvice()}
          
          {assignments.length === 0 ? (
            <p className="text-slate-500 italic">Тапсырмалар жоқ.</p>
          ) : (
            <div className="grid gap-3">
              {assignments.map((a) => (
                <Card key={a.id} className="flex flex-row items-center justify-between p-4 shadow-sm border-l-4 border-l-blue-500 bg-white">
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

      <Dialog open={isProModalOpen} onOpenChange={setIsProModalOpen}>
        <DialogContent className="sm:max-w-md text-center">
          <DialogHeader>
            <DialogTitle className="text-2xl">⭐ PlaNUfy PRO-ға өтіңіз</DialogTitle>
            <DialogDescription className="pt-4 text-slate-600">
              Бұл мүмкіндік тек <strong>PRO</strong> пайдаланушыларға қолжетімді. 
              <br /><br />
              PRO нұсқасымен сіз барлық курстардың дедлайндарын бір кликпен қоса аласыз. (Семестрге бар болғаны 500₸)
              <br /><br />
              <strong>Қолжетімділікті белсендіру үшін Telegram-ға жазыңыз:</strong>
              <div className="mt-4 p-3 bg-blue-50 rounded-lg border border-blue-200">
                <a 
                  href="https://t.me/yerakl" 
                  target="_blank" 
                  className="text-blue-600 font-bold text-lg hover:underline"
                >
                  @yerakl
                </a>
              </div>
            </DialogDescription>
          </DialogHeader>
          <Button onClick={() => setIsProModalOpen(false)} className="mt-4 w-full">Жабу</Button>
        </DialogContent>
      </Dialog>
    </main>
  )
}
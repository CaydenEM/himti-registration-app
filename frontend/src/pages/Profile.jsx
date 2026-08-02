import { useState } from 'react'
import useAuth from '../hooks/useAuth'
import useToast from '../hooks/useToast'
import { updateProfile as saveProfile } from '../services/api'
import Card from '../components/Card'
import Input from '../components/Input'
import Button from '../components/Button'
import BackButton from '../components/BackButton'
import { User, Mail, Shield, Save } from 'lucide-react'

const CAMPUSES = [
  'BINUS Kemanggisan',
  'BINUS Alam Sutra',
  'BINUS Bekasi',
  'BINUS Bandung',
  'BINUS Semarang',
  'BINUS Malang',
]

export default function Profile() {
  const { user, updateProfile } = useAuth()
  const toast = useToast()
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    fullName: user?.name || '',
    phone: user?.phone || '',
    studyProgram: user?.studyProgram || '',
    intakeYear: String(user?.intakeYear || ''),
    campus: user?.campus || '',
    instagramUsername: user?.instagramUsername || '',
  })
  const [errors, setErrors] = useState({})
  const backTo = user?.role === 'admin' ? '/admin' : '/dashboard'

  const handleChange = (event) => {
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
  }

  const validate = () => {
    const nextErrors = {}
    if (form.fullName.trim().length < 3) nextErrors.fullName = 'Use at least 3 characters'
    if (!/^\d{10,15}$/.test(form.phone)) nextErrors.phone = 'Phone must be 10-15 digits'
    if (!form.studyProgram.trim()) nextErrors.studyProgram = 'Study program is required'
    const year = Number(form.intakeYear)
    if (!Number.isInteger(year) || year < 1900 || year > 2100) nextErrors.intakeYear = 'Enter a valid year'
    if (!form.campus) nextErrors.campus = 'Campus is required'
    return nextErrors
  }

  const handleSave = async (event) => {
    event.preventDefault()
    const validationErrors = validate()
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length) return

    setSaving(true)
    try {
      const profile = await saveProfile({
        ...form,
        fullName: form.fullName.trim(),
        phone: form.phone.trim(),
        studyProgram: form.studyProgram.trim(),
        intakeYear: Number(form.intakeYear),
        instagramUsername: form.instagramUsername.trim() || null,
      })
      updateProfile(profile)
      toast.success('Profile updated')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSaving(false)
    }
  }

  return (
    <div className="min-h-screen relative">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-100px] right-[-100px] w-[400px] h-[400px] bg-white/[2%] rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4 py-12">
        <BackButton to={backTo} label={user?.role === 'admin' ? 'Back to Admin' : 'Back to My Application'} />
        <h1 className="text-2xl font-bold text-white mb-8">Profile</h1>

        <div className="space-y-4">
          <Card className="p-6 flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-white/10 flex items-center justify-center">
              <User className="h-7 w-7 text-zinc-300" />
            </div>
            <div>
              <p className="text-lg font-semibold text-white">{user?.name}</p>
              <p className="text-sm text-zinc-500 capitalize">{user?.role}</p>
            </div>
          </Card>

          <Card className="p-7">
            <h2 className="text-sm font-semibold text-white mb-5">Account Information</h2>
            <form onSubmit={handleSave} className="space-y-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Full Name" name="fullName" value={form.fullName} onChange={handleChange} error={errors.fullName} />
                <Input label="Phone" name="phone" type="tel" value={form.phone} onChange={handleChange} error={errors.phone} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <Input label="Study Program" name="studyProgram" value={form.studyProgram} onChange={handleChange} error={errors.studyProgram} />
                <Input label="Intake Year" name="intakeYear" type="number" value={form.intakeYear} onChange={handleChange} error={errors.intakeYear} />
              </div>
              <div className="grid sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-zinc-300 mb-1.5">Campus</label>
                  <select name="campus" value={form.campus} onChange={handleChange}
                    className="block w-full rounded-xl border border-zinc-700/60 bg-zinc-900/60 px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white/10">
                    <option value="">Select campus</option>
                    {CAMPUSES.map((campus) => <option key={campus} value={campus}>{campus}</option>)}
                  </select>
                  {errors.campus && <p className="text-xs text-red-400 mt-1">{errors.campus}</p>}
                </div>
                <Input label="Instagram (optional)" name="instagramUsername" value={form.instagramUsername} onChange={handleChange} />
              </div>

              <div className="grid sm:grid-cols-2 gap-3 pt-2">
                <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-800/40 border border-white/[6%]">
                  <Mail className="h-4 w-4 text-zinc-500 shrink-0" />
                  <div><p className="text-sm text-zinc-300">{user?.email}</p><p className="text-xs text-zinc-500">Email (read only)</p></div>
                </div>
                <div className="flex items-center gap-3 p-3 rounded-xl bg-zinc-800/40 border border-white/[6%]">
                  <Shield className="h-4 w-4 text-zinc-500 shrink-0" />
                  <div><p className="text-sm text-zinc-300 capitalize">{user?.role}</p><p className="text-xs text-zinc-500">Role</p></div>
                </div>
              </div>

              <div className="pt-3">
                <Button type="submit" loading={saving}><Save className="h-4 w-4" /> Save Changes</Button>
              </div>
            </form>
          </Card>
        </div>
      </div>
    </div>
  )
}

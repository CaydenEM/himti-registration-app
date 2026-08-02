import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getDivisions, getMyApplication, submitApplication, updateApplication } from '../services/api'
import useToast from '../hooks/useToast'
import Card from '../components/Card'
import Input from '../components/Input'
import Button from '../components/Button'
import { PageSpinner } from '../components/Spinner'
import BackButton from '../components/BackButton'
import { Save, Send } from 'lucide-react'

const EMPTY_FORM = {
  divisionId: '',
  motivation: '',
  reasonForJoining: '',
  relevantSkills: '',
  organizationalExperience: '',
  portfolioUrl: '',
  linkedinUrl: '',
  githubUrl: '',
  additionalNotes: '',
  timeCommitmentAgreed: false,
}

function TextArea({ label, name, value, error, placeholder, onChange }) {
  return (
    <div>
      <label className="block text-sm font-medium text-zinc-300 mb-1.5">{label}</label>
      <textarea name={name} value={value} onChange={onChange} placeholder={placeholder} rows={4}
        className="block w-full rounded-xl border border-zinc-700/60 bg-zinc-900/60 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 focus:ring-white/10 resize-y" />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function fromApplication(application) {
  return {
    divisionId: application.division_id || '',
    motivation: application.motivation || '',
    reasonForJoining: application.reason_for_joining || '',
    relevantSkills: application.relevant_skills || '',
    organizationalExperience: application.organizational_experience || '',
    portfolioUrl: application.portfolio_url || '',
    linkedinUrl: application.linkedin_url || '',
    githubUrl: application.github_url || '',
    additionalNotes: application.additional_notes || '',
    timeCommitmentAgreed: Boolean(application.time_commitment_agreed),
  }
}

export default function Apply() {
  const navigate = useNavigate()
  const toast = useToast()
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [divisions, setDivisions] = useState([])
  const [existing, setExisting] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    const load = async () => {
      try {
        const divisionData = await getDivisions()
        setDivisions(divisionData)

        const application = await getMyApplication()
        if (application) {
          setExisting(application)
          setForm(fromApplication(application))
        }
      } catch (error) {
        toast.error(error.message)
      } finally {
        setLoading(false)
      }
    }
    load()
  }, [toast])

  const handleChange = (event) => {
    const value = event.target.type === 'checkbox' ? event.target.checked : event.target.value
    setForm((current) => ({ ...current, [event.target.name]: value }))
    setErrors((current) => ({ ...current, [event.target.name]: '' }))
  }

  const validate = () => {
    const nextErrors = {}
    if (!form.divisionId) nextErrors.divisionId = 'Select a division'
    if (form.motivation.trim().length < 10) nextErrors.motivation = 'Use at least 10 characters'
    if (form.reasonForJoining.trim().length < 10) nextErrors.reasonForJoining = 'Use at least 10 characters'
    if (form.relevantSkills.trim().length < 3) nextErrors.relevantSkills = 'Use at least 3 characters'
    if (!existing && !form.timeCommitmentAgreed) nextErrors.timeCommitmentAgreed = 'You must agree before submitting'
    return nextErrors
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validate()
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length) return

    const payload = {
      divisionId: form.divisionId,
      motivation: form.motivation.trim(),
      reasonForJoining: form.reasonForJoining.trim(),
      relevantSkills: form.relevantSkills.trim(),
      organizationalExperience: form.organizationalExperience.trim() || null,
      portfolioUrl: form.portfolioUrl.trim() || null,
      linkedinUrl: form.linkedinUrl.trim() || null,
      githubUrl: form.githubUrl.trim() || null,
      additionalNotes: form.additionalNotes.trim() || null,
    }
    if (!existing) payload.timeCommitmentAgreed = form.timeCommitmentAgreed

    setSubmitting(true)
    try {
      if (existing) {
        await updateApplication(payload)
        toast.success('Application updated')
      } else {
        await submitApplication(payload)
        toast.success('Application submitted')
      }
      navigate('/dashboard')
    } catch (error) {
      toast.error(error.message)
    } finally {
      setSubmitting(false)
    }
  }

  if (loading) return <PageSpinner />

  if (existing && existing.status !== 'PENDING') {
    return (
      <div className="min-h-screen flex items-center justify-center px-4">
        <Card className="p-10 max-w-md text-center">
          <h1 className="text-xl font-bold text-white mb-2">Application already reviewed</h1>
          <p className="text-sm text-zinc-400 mb-5">Reviewed applications cannot be edited.</p>
          <Link to="/dashboard"><Button>View Application</Button></Link>
        </Card>
      </div>
    )
  }

  return (
    <div className="min-h-screen relative py-12">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-100px] right-[-100px] w-[400px] h-[400px] bg-white/[2%] rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4">
        <BackButton to="/dashboard" label="Back to My Application" />
        <h1 className="text-2xl font-bold text-white mb-2">{existing ? 'Update Application' : 'Apply to Join HIMTI'}</h1>
        <p className="text-sm text-zinc-500 mb-8">
          {existing ? 'You can edit this application while it is pending.' : 'Choose one division and tell us how you would contribute.'}
        </p>

        <Card className="p-7">
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-medium text-zinc-300 mb-1.5">Division</label>
              <select name="divisionId" value={form.divisionId} onChange={handleChange}
                className="block w-full rounded-xl border border-zinc-700/60 bg-zinc-900/60 px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 focus:ring-white/10">
                <option value="">Select division</option>
                {divisions.map((division) => (
                  <option key={division.id} value={division.id}>{division.name}</option>
                ))}
              </select>
              {errors.divisionId && <p className="text-xs text-red-400 mt-1">{errors.divisionId}</p>}
              {divisions.length === 0 && <p className="text-xs text-amber-400 mt-2">No active divisions are available.</p>}
            </div>

            <TextArea label="Motivation" name="motivation" value={form.motivation} onChange={handleChange}
              error={errors.motivation} placeholder="Why do you want to join HIMTI?" />
            <TextArea label="Reason for Choosing This Division" name="reasonForJoining" value={form.reasonForJoining}
              onChange={handleChange} error={errors.reasonForJoining} placeholder="Why is this division the right fit for you?" />
            <TextArea label="Relevant Skills" name="relevantSkills" value={form.relevantSkills}
              onChange={handleChange} error={errors.relevantSkills} placeholder="What knowledge or skills can you contribute?" />
            <TextArea label="Organizational Experience (optional)" name="organizationalExperience"
              value={form.organizationalExperience} onChange={handleChange} placeholder="Previous organization or teamwork experience" />

            <div className="grid sm:grid-cols-2 gap-4 pt-2 border-t border-white/[6%]">
              <Input label="Portfolio URL (optional)" name="portfolioUrl" type="url" placeholder="https://" value={form.portfolioUrl} onChange={handleChange} />
              <Input label="LinkedIn URL (optional)" name="linkedinUrl" type="url" placeholder="https://" value={form.linkedinUrl} onChange={handleChange} />
            </div>
            <Input label="GitHub URL (optional)" name="githubUrl" type="url" placeholder="https://" value={form.githubUrl} onChange={handleChange} />
            <TextArea label="Additional Notes (optional)" name="additionalNotes" value={form.additionalNotes}
              onChange={handleChange} placeholder="Anything else the reviewers should know?" />

            {!existing && (
              <label className="flex items-start gap-3 cursor-pointer p-4 rounded-xl bg-zinc-800/40 border border-white/[6%]">
                <input type="checkbox" name="timeCommitmentAgreed" checked={form.timeCommitmentAgreed} onChange={handleChange}
                  className="mt-1 h-4 w-4 rounded border-zinc-600 bg-zinc-800 accent-white" />
                <span className="text-sm text-zinc-300">
                  I understand the time commitment and agree to contribute actively if selected.
                  {errors.timeCommitmentAgreed && <span className="block text-xs text-red-400 mt-1">{errors.timeCommitmentAgreed}</span>}
                </span>
              </label>
            )}

            <div className="flex justify-end pt-4 border-t border-white/[6%]">
              <Button type="submit" loading={submitting} disabled={divisions.length === 0}>
                {existing ? <Save className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                {existing ? 'Save Changes' : 'Submit Application'}
              </Button>
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}

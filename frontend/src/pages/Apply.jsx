import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ChevronLeft, ChevronRight, Save, Send } from 'lucide-react'
import { getDivisions, getMyApplication, submitApplication, updateApplication } from '../services/api'
import useAuth from '../hooks/useAuth'
import useToast from '../hooks/useToast'
import Card from '../components/Card'
import Input from '../components/Input'
import Button from '../components/Button'
import { PageSpinner } from '../components/Spinner'
import BackButton from '../components/BackButton'

const STEPS = ['Data Diri', 'Prioritas 1', 'Prioritas 2', 'Prioritas 3', 'Finalisasi']

const EMPTY_FORM = {
  gpa: '',
  lineId: '',
  motivation: '',
  relevantSkills: '',
  organizationalExperience: '',
  additionalNotes: '',
  divisionId: '',
  reasonForJoining: '',
  divisionId2: '',
  reasonForJoining2: '',
  divisionId3: '',
  reasonForJoining3: '',
  portfolioUrl: '',
  cvUrl: '',
  linkedinUrl: '',
  githubUrl: '',
  commitmentLetterUrl: '',
  timeCommitmentAgreed: false,
}

function TextArea({ label, name, value, error, placeholder, onChange, rows = 4 }) {
  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-zinc-300 mb-1.5">{label}</label>
      <textarea id={name} name={name} value={value} onChange={onChange} placeholder={placeholder} rows={rows}
        className={`block w-full rounded-xl border bg-zinc-900/60 px-4 py-2.5 text-sm text-white placeholder-zinc-500 focus:outline-none focus:ring-2 resize-y ${
          error ? 'border-red-500/50 focus:ring-red-500/20' : 'border-zinc-700/60 focus:ring-white/10'
        }`} />
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function DivisionSelect({ label, name, value, error, divisions, selectedIds, onChange }) {
  const groups = useMemo(() => {
    const result = new Map()
    divisions.forEach((division) => {
      const key = division.commission_number
        ? `Komisi ${division.commission_number} — ${division.commission_name}`
        : 'Other'
      if (!result.has(key)) result.set(key, [])
      result.get(key).push(division)
    })
    return [...result.entries()]
  }, [divisions])

  return (
    <div>
      <label htmlFor={name} className="block text-sm font-medium text-zinc-300 mb-1.5">{label}</label>
      <select id={name} name={name} value={value} onChange={onChange}
        className={`block w-full rounded-xl border bg-zinc-900/60 px-4 py-2.5 text-sm text-white focus:outline-none focus:ring-2 ${
          error ? 'border-red-500/50 focus:ring-red-500/20' : 'border-zinc-700/60 focus:ring-white/10'
        }`}>
        <option value="">Select division</option>
        {groups.map(([group, options]) => (
          <optgroup key={group} label={group}>
            {options.map((division) => (
              <option key={division.id} value={division.id}
                disabled={division.id !== value && selectedIds.includes(division.id)}>
                {division.name}
              </option>
            ))}
          </optgroup>
        ))}
      </select>
      {error && <p className="text-xs text-red-400 mt-1">{error}</p>}
    </div>
  )
}

function fromApplication(application) {
  return {
    gpa: application.gpa ?? '',
    lineId: application.line_id || '',
    motivation: application.motivation || '',
    relevantSkills: application.relevant_skills || '',
    organizationalExperience: application.organizational_experience || '',
    additionalNotes: application.additional_notes || '',
    divisionId: application.division_id || '',
    reasonForJoining: application.reason_for_joining || '',
    divisionId2: application.division_id_2 || '',
    reasonForJoining2: application.reason_for_joining_2 || '',
    divisionId3: application.division_id_3 || '',
    reasonForJoining3: application.reason_for_joining_3 || '',
    portfolioUrl: application.portfolio_url || '',
    cvUrl: application.cv_url || '',
    linkedinUrl: application.linkedin_url || '',
    githubUrl: application.github_url || '',
    commitmentLetterUrl: application.commitment_letter_url || '',
    timeCommitmentAgreed: Boolean(application.time_commitment_agreed),
  }
}

function isValidUrl(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'http:' || url.protocol === 'https:'
  } catch {
    return false
  }
}

export default function Apply() {
  const navigate = useNavigate()
  const toast = useToast()
  const { user } = useAuth()
  const [step, setStep] = useState(1)
  const [loading, setLoading] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [divisions, setDivisions] = useState([])
  const [existing, setExisting] = useState(null)
  const [form, setForm] = useState(EMPTY_FORM)
  const [errors, setErrors] = useState({})

  useEffect(() => {
    const load = async () => {
      try {
        const [divisionData, application] = await Promise.all([getDivisions(), getMyApplication()])
        setDivisions(divisionData)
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

  const validateStep = (currentStep) => {
    const nextErrors = {}
    if (currentStep === 1) {
      const gpa = Number(form.gpa)
      if (form.gpa === '' || Number.isNaN(gpa) || gpa < 0 || gpa > 4) nextErrors.gpa = 'Enter a GPA from 0.00 to 4.00'
      if (!form.lineId.trim()) nextErrors.lineId = 'LINE ID is required'
      if (form.motivation.trim().length < 10) nextErrors.motivation = 'Use at least 10 characters'
      if (form.relevantSkills.trim().length < 3) nextErrors.relevantSkills = 'Use at least 3 characters'
    }
    if (currentStep === 2) {
      if (!form.divisionId) nextErrors.divisionId = 'Select your first-priority division'
      if (form.reasonForJoining.trim().length < 10) nextErrors.reasonForJoining = 'Use at least 10 characters'
    }
    if (currentStep === 3) {
      if (!form.divisionId2) nextErrors.divisionId2 = 'Select your second-priority division'
      if (form.divisionId2 === form.divisionId) nextErrors.divisionId2 = 'Choose a different division'
      if (form.reasonForJoining2.trim().length < 10) nextErrors.reasonForJoining2 = 'Use at least 10 characters'
    }
    if (currentStep === 4) {
      if (!form.divisionId3) nextErrors.divisionId3 = 'Select your third-priority division'
      if ([form.divisionId, form.divisionId2].includes(form.divisionId3)) nextErrors.divisionId3 = 'Choose a different division'
      if (form.reasonForJoining3.trim().length < 10) nextErrors.reasonForJoining3 = 'Use at least 10 characters'
    }
    if (currentStep === 5) {
      if (!isValidUrl(form.cvUrl)) nextErrors.cvUrl = 'Enter a valid public CV URL'
      if (!isValidUrl(form.commitmentLetterUrl)) nextErrors.commitmentLetterUrl = 'Enter a valid public commitment-letter URL'
      for (const field of ['portfolioUrl', 'linkedinUrl', 'githubUrl']) {
        if (form[field] && !isValidUrl(form[field])) nextErrors[field] = 'Enter a valid URL'
      }
      if (!form.timeCommitmentAgreed) nextErrors.timeCommitmentAgreed = 'You must confirm your commitment'
    }
    return nextErrors
  }

  const goNext = () => {
    const validationErrors = validateStep(step)
    setErrors(validationErrors)
    if (!Object.keys(validationErrors).length) setStep((current) => current + 1)
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    const validationErrors = validateStep(5)
    setErrors(validationErrors)
    if (Object.keys(validationErrors).length) return

    const payload = {
      gpa: Number(form.gpa),
      lineId: form.lineId.trim(),
      motivation: form.motivation.trim(),
      relevantSkills: form.relevantSkills.trim(),
      organizationalExperience: form.organizationalExperience.trim() || null,
      additionalNotes: form.additionalNotes.trim() || null,
      divisionId: form.divisionId,
      reasonForJoining: form.reasonForJoining.trim(),
      divisionId2: form.divisionId2,
      reasonForJoining2: form.reasonForJoining2.trim(),
      divisionId3: form.divisionId3,
      reasonForJoining3: form.reasonForJoining3.trim(),
      portfolioUrl: form.portfolioUrl.trim() || null,
      cvUrl: form.cvUrl.trim(),
      linkedinUrl: form.linkedinUrl.trim() || null,
      githubUrl: form.githubUrl.trim() || null,
      commitmentLetterUrl: form.commitmentLetterUrl.trim(),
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
      if (error.errors?.length) {
        setErrors(Object.fromEntries(error.errors.map((item) => [item.field, item.message])))
      }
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

  const selectedIds = [form.divisionId, form.divisionId2, form.divisionId3].filter(Boolean)
  const divisionName = (id) => divisions.find((division) => division.id === id)?.name || 'Not selected'

  return (
    <div className="min-h-screen relative py-12">
      <div className="absolute inset-0 pointer-events-none">
        <div className="absolute top-[-100px] right-[-100px] w-[400px] h-[400px] bg-white/[2%] rounded-full blur-[100px]" />
      </div>

      <div className="relative z-10 max-w-2xl mx-auto px-4">
        <BackButton to="/dashboard" label="Back to My Application" />
        <h1 className="text-2xl font-bold text-white mb-2">{existing ? 'Update Application' : 'Apply to Join HIMTI'}</h1>
        <p className="text-sm text-zinc-500 mb-2">Step {step} of {STEPS.length}: {STEPS[step - 1]}</p>
        <p className="text-sm text-zinc-500 mb-6">Complete each section and rank three different division choices.</p>

        <div className="flex gap-1 mb-8" aria-label={`Step ${step} of ${STEPS.length}`}>
          {STEPS.map((label, index) => (
            <div key={label} className={`flex-1 h-1 rounded-full transition-colors ${index < step ? 'bg-white' : 'bg-zinc-800'}`} />
          ))}
        </div>

        <Card className="p-7 animate-fade-in" key={step}>
          <form onSubmit={handleSubmit}>
            {step === 1 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-white">Personal Data & Contribution</h2>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Full Name" value={user?.name || ''} disabled />
                  <Input label="NIM" value={user?.nim || ''} disabled />
                  <Input label="Phone Number" value={user?.phone || ''} disabled />
                  <Input label="Campus" value={user?.campus || ''} disabled />
                  <Input label="GPA / IPK" name="gpa" type="number" step="0.01" min="0" max="4"
                    placeholder="3.50" value={form.gpa} onChange={handleChange} error={errors.gpa} />
                  <Input label="LINE ID" name="lineId" placeholder="your_line_id"
                    value={form.lineId} onChange={handleChange} error={errors.lineId} />
                </div>
                <p className="text-xs text-zinc-500">Update locked account details from the Profile page.</p>
                <TextArea label="Motivation for Joining HIMTI" name="motivation" value={form.motivation}
                  onChange={handleChange} error={errors.motivation} placeholder="Why do you want to join HIMTI?" />
                <TextArea label="Relevant Skills" name="relevantSkills" value={form.relevantSkills}
                  onChange={handleChange} error={errors.relevantSkills} placeholder="What skills can you contribute?" />
                <TextArea label="Organizational Experience (optional)" name="organizationalExperience"
                  value={form.organizationalExperience} onChange={handleChange} placeholder="Previous organization or teamwork experience" />
                <TextArea label="Additional Notes (optional)" name="additionalNotes"
                  value={form.additionalNotes} onChange={handleChange} placeholder="Anything else reviewers should know?" />
              </div>
            )}

            {step === 2 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-white">1st Priority Division</h2>
                <DivisionSelect label="Choose your top priority" name="divisionId" value={form.divisionId}
                  error={errors.divisionId} divisions={divisions} selectedIds={selectedIds} onChange={handleChange} />
                <TextArea label="Why this division?" name="reasonForJoining" value={form.reasonForJoining}
                  onChange={handleChange} error={errors.reasonForJoining} placeholder="Explain why this is your first choice." />
              </div>
            )}

            {step === 3 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-white">2nd Priority Division</h2>
                <DivisionSelect label="Choose your second priority" name="divisionId2" value={form.divisionId2}
                  error={errors.divisionId2} divisions={divisions} selectedIds={selectedIds} onChange={handleChange} />
                <TextArea label="Why this division?" name="reasonForJoining2" value={form.reasonForJoining2}
                  onChange={handleChange} error={errors.reasonForJoining2} placeholder="Explain why this is your second choice." />
              </div>
            )}

            {step === 4 && (
              <div className="space-y-4">
                <h2 className="text-sm font-semibold text-white">3rd Priority Division</h2>
                <DivisionSelect label="Choose your third priority" name="divisionId3" value={form.divisionId3}
                  error={errors.divisionId3} divisions={divisions} selectedIds={selectedIds} onChange={handleChange} />
                <TextArea label="Why this division?" name="reasonForJoining3" value={form.reasonForJoining3}
                  onChange={handleChange} error={errors.reasonForJoining3} placeholder="Explain why this is your third choice." />
              </div>
            )}

            {step === 5 && (
              <div className="space-y-5">
                <h2 className="text-sm font-semibold text-white">Links, Documents & Confirmation</h2>
                <Input label="CV URL" name="cvUrl" type="url" placeholder="https://drive.google.com/..."
                  value={form.cvUrl} onChange={handleChange} error={errors.cvUrl} />
                <Input label="Commitment Letter URL" name="commitmentLetterUrl" type="url" placeholder="https://drive.google.com/..."
                  value={form.commitmentLetterUrl} onChange={handleChange} error={errors.commitmentLetterUrl} />
                <p className="text-xs text-zinc-500">Upload public-view files to Google Drive or Dropbox and paste their links here.</p>
                <div className="grid sm:grid-cols-2 gap-4">
                  <Input label="Portfolio URL (optional)" name="portfolioUrl" type="url" placeholder="https://"
                    value={form.portfolioUrl} onChange={handleChange} error={errors.portfolioUrl} />
                  <Input label="LinkedIn URL (optional)" name="linkedinUrl" type="url" placeholder="https://"
                    value={form.linkedinUrl} onChange={handleChange} error={errors.linkedinUrl} />
                </div>
                <Input label="GitHub URL (optional)" name="githubUrl" type="url" placeholder="https://"
                  value={form.githubUrl} onChange={handleChange} error={errors.githubUrl} />

                <div className="p-4 rounded-xl bg-zinc-800/40 border border-white/[6%]">
                  <h3 className="text-sm font-semibold text-white mb-3">Your Division Choices</h3>
                  <div className="space-y-2 text-sm text-zinc-300">
                    <p>1st Priority: <strong className="text-white">{divisionName(form.divisionId)}</strong></p>
                    <p>2nd Priority: <strong className="text-white">{divisionName(form.divisionId2)}</strong></p>
                    <p>3rd Priority: <strong className="text-white">{divisionName(form.divisionId3)}</strong></p>
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer p-4 rounded-xl bg-zinc-800/40 border border-white/[6%]">
                  <input type="checkbox" name="timeCommitmentAgreed" checked={form.timeCommitmentAgreed} onChange={handleChange}
                    className="mt-1 h-4 w-4 rounded border-zinc-600 bg-zinc-800 accent-white" />
                  <span className="text-sm text-zinc-300">
                    I confirm these choices and commit to contributing actively if selected.
                    {errors.timeCommitmentAgreed && <span className="block text-xs text-red-400 mt-1">{errors.timeCommitmentAgreed}</span>}
                  </span>
                </label>
              </div>
            )}

            <div className="flex items-center justify-between pt-6 mt-6 border-t border-white/[6%]">
              {step > 1 ? (
                <Button type="button" variant="secondary" onClick={() => setStep((current) => current - 1)}>
                  <ChevronLeft className="h-4 w-4" /> Previous
                </Button>
              ) : <div />}
              {step < STEPS.length ? (
                <Button type="button" onClick={goNext} disabled={divisions.length === 0}>
                  Next <ChevronRight className="h-4 w-4" />
                </Button>
              ) : (
                <Button type="submit" loading={submitting}>
                  {existing ? <Save className="h-4 w-4" /> : <Send className="h-4 w-4" />}
                  {existing ? 'Save Changes' : 'Submit Application'}
                </Button>
              )}
            </div>
          </form>
        </Card>
      </div>
    </div>
  )
}

import { useState, type FormEvent } from "react";
import { Link } from "react-router-dom";
import { ErrorNote, Field, errText, usePageTitle } from "../components/ui";
import { LIMITS } from "../domain/rules";
import { useStore } from "../store";
import type { Education, Experience, OpenTo } from "../types";

export function EditProfilePage() {
  const {
    me,
    updateProfile,
    addExperience,
    updateExperience,
    removeExperience,
    addEducation,
    updateEducation,
    removeEducation,
    addSkill,
    removeSkill,
  } = useStore();
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const [name, setName] = useState(me?.name ?? "");
  const [headline, setHeadline] = useState(me?.headline ?? "");
  const [location, setLocation] = useState(me?.location ?? "");
  const [about, setAbout] = useState(me?.about ?? "");
  const [openTo, setOpenTo] = useState<OpenTo>(me?.openTo ?? "quiet");
  const [skill, setSkill] = useState("");
  usePageTitle("Edit profile");

  if (!me) return null;

  function run(action: () => void) {
    setError("");
    setSaved(false);
    try {
      action();
      setSaved(true);
    } catch (err) {
      setError(errText(err));
    }
  }

  function onBasics(event: FormEvent) {
    event.preventDefault();
    run(() => updateProfile({ name, headline, location, about, openTo }));
  }

  return (
    <div className="page">
      <div className="page-head">
        <div>
          <p className="eyebrow">Your page</p>
          <h1>Edit profile</h1>
          <p className="lede">
            This stays on your profile. <Link to="/compose">To appear in the feed, post an opening or a note.</Link>
          </p>
        </div>
      </div>
      <ErrorNote>{error}</ErrorNote>
      {saved ? <p className="saved">Saved.</p> : null}
      <form className="form" onSubmit={onBasics}>
        <Field label="Name">
          <input value={name} onChange={(event) => setName(event.target.value)} maxLength={LIMITS.name} required />
        </Field>
        <Field label="Headline">
          <input value={headline} onChange={(event) => setHeadline(event.target.value)} maxLength={LIMITS.headline} />
        </Field>
        <Field label="Location">
          <input value={location} onChange={(event) => setLocation(event.target.value)} maxLength={LIMITS.location} />
        </Field>
        <Field label="About" hint="Shown on your profile. It does not publish a post.">
          <textarea value={about} onChange={(event) => setAbout(event.target.value)} maxLength={LIMITS.about} rows={5} />
        </Field>
        <fieldset className="field">
          <legend>On your profile</legend>
          <label className="check">
            <input type="radio" name="openTo" checked={openTo === "hiring"} onChange={() => setOpenTo("hiring")} />
            Hiring
          </label>
          <label className="check">
            <input type="radio" name="openTo" checked={openTo === "looking"} onChange={() => setOpenTo("looking")} />
            Looking for work
          </label>
          <label className="check">
            <input type="radio" name="openTo" checked={openTo === "quiet"} onChange={() => setOpenTo("quiet")} />
            Neither
          </label>
          <small>Shown on your profile. It does not publish a post.</small>
        </fieldset>
        <button className="button" type="submit">
          Save profile
        </button>
      </form>

      <section className="section edit-records">
        <h2>Experience</h2>
        {me.experience.map((job) => (
          <ExperienceEditor
            key={job.id}
            job={job}
            onSave={(input) => run(() => updateExperience(job.id, input))}
            onRemove={() => run(() => removeExperience(job.id))}
          />
        ))}
        <RecordForm
          kind="experience"
          onSubmit={(input) => run(() => addExperience(input as Omit<Experience, "id">))}
        />
      </section>

      <section className="section edit-records">
        <h2>Education</h2>
        {me.education.map((school) => (
          <EducationEditor
            key={school.id}
            school={school}
            onSave={(input) => run(() => updateEducation(school.id, input))}
            onRemove={() => run(() => removeEducation(school.id))}
          />
        ))}
        <RecordForm kind="education" onSubmit={(input) => run(() => addEducation(input as Omit<Education, "id">))} />
      </section>

      <section className="section edit-skills">
        <h2>Skills</h2>
        <ul className="chips">
          {me.skills.map((item) => (
            <li key={item}>
              {item}
              <button type="button" className="text-button" onClick={() => run(() => removeSkill(item))}>
                Remove
              </button>
            </li>
          ))}
        </ul>
        <form
          className="form inline-form"
          onSubmit={(event) => {
            event.preventDefault();
            run(() => addSkill(skill));
            setSkill("");
          }}
        >
          <Field label="Add a skill">
            <input value={skill} onChange={(event) => setSkill(event.target.value)} maxLength={LIMITS.skill} />
          </Field>
          <button className="button secondary" type="submit">
            Add skill
          </button>
        </form>
      </section>
    </div>
  );
}

function ExperienceEditor({
  job,
  onSave,
  onRemove,
}: {
  job: Experience;
  onSave: (input: Omit<Experience, "id">) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [title, setTitle] = useState(job.title);
  const [company, setCompany] = useState(job.company);
  const [start, setStart] = useState(job.start);
  const [end, setEnd] = useState(job.end);
  const [description, setDescription] = useState(job.description);

  if (!open) {
    return (
      <div className="block">
        <strong>{job.title}</strong>
        <p className="meta">
          {job.company} · {job.start} – {job.end}
        </p>
        <div className="cluster">
          <button type="button" className="button quiet" onClick={() => setOpen(true)}>
            Edit
          </button>
          <button type="button" className="button quiet" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    );
  }

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ title, company, start, end, description });
        setOpen(false);
      }}
    >
      <Field label="Title">
        <input value={title} onChange={(event) => setTitle(event.target.value)} required />
      </Field>
      <Field label="Company">
        <input value={company} onChange={(event) => setCompany(event.target.value)} required />
      </Field>
      <Field label="Start">
        <input value={start} onChange={(event) => setStart(event.target.value)} required />
      </Field>
      <Field label="End" hint="Use Now if you still work there.">
        <input value={end} onChange={(event) => setEnd(event.target.value)} required />
      </Field>
      <Field label="Description">
        <textarea value={description} onChange={(event) => setDescription(event.target.value)} rows={3} />
      </Field>
      <div className="cluster">
        <button className="button" type="submit">
          Save job
        </button>
        <button type="button" className="button quiet" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function EducationEditor({
  school,
  onSave,
  onRemove,
}: {
  school: Education;
  onSave: (input: Omit<Education, "id">) => void;
  onRemove: () => void;
}) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(school.school);
  const [credential, setCredential] = useState(school.credential);
  const [year, setYear] = useState(school.year);
  if (!open) {
    return (
      <div className="block">
        <strong>{school.school}</strong>
        <p className="meta">
          {school.credential} · {school.year}
        </p>
        <div className="cluster">
          <button type="button" className="button quiet" onClick={() => setOpen(true)}>
            Edit
          </button>
          <button type="button" className="button quiet" onClick={onRemove}>
            Remove
          </button>
        </div>
      </div>
    );
  }
  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        onSave({ school: name, credential, year });
        setOpen(false);
      }}
    >
      <Field label="School">
        <input value={name} onChange={(event) => setName(event.target.value)} required />
      </Field>
      <Field label="Credential">
        <input value={credential} onChange={(event) => setCredential(event.target.value)} required />
      </Field>
      <Field label="Year">
        <input value={year} onChange={(event) => setYear(event.target.value)} required />
      </Field>
      <div className="cluster">
        <button className="button" type="submit">
          Save school
        </button>
        <button type="button" className="button quiet" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function RecordForm({
  kind,
  onSubmit,
}: {
  kind: "experience" | "education";
  onSubmit: (input: Omit<Experience, "id"> | Omit<Education, "id">) => void;
}) {
  const [open, setOpen] = useState(false);
  const [a, setA] = useState("");
  const [b, setB] = useState("");
  const [c, setC] = useState("");
  const [d, setD] = useState("");
  const [e, setE] = useState("");

  if (!open) {
    return (
      <button type="button" className="button secondary" onClick={() => setOpen(true)}>
        {kind === "experience" ? "Add experience" : "Add education"}
      </button>
    );
  }

  return (
    <form
      className="form"
      onSubmit={(event) => {
        event.preventDefault();
        if (kind === "experience") onSubmit({ title: a, company: b, start: c, end: d, description: e });
        else onSubmit({ school: a, credential: b, year: c });
        setA("");
        setB("");
        setC("");
        setD("");
        setE("");
        setOpen(false);
      }}
    >
      {kind === "experience" ? (
        <>
          <Field label="Title">
            <input value={a} onChange={(event) => setA(event.target.value)} required />
          </Field>
          <Field label="Company">
            <input value={b} onChange={(event) => setB(event.target.value)} required />
          </Field>
          <Field label="Start">
            <input value={c} onChange={(event) => setC(event.target.value)} required />
          </Field>
          <Field label="End" hint="Use Now if you still work there.">
            <input value={d} onChange={(event) => setD(event.target.value)} required />
          </Field>
          <Field label="Description">
            <textarea value={e} onChange={(event) => setE(event.target.value)} rows={3} />
          </Field>
        </>
      ) : (
        <>
          <Field label="School">
            <input value={a} onChange={(event) => setA(event.target.value)} required />
          </Field>
          <Field label="Credential">
            <input value={b} onChange={(event) => setB(event.target.value)} required />
          </Field>
          <Field label="Year">
            <input value={c} onChange={(event) => setC(event.target.value)} required />
          </Field>
        </>
      )}
      <div className="cluster">
        <button className="button" type="submit">
          Add
        </button>
        <button type="button" className="button quiet" onClick={() => setOpen(false)}>
          Cancel
        </button>
      </div>
    </form>
  );
}

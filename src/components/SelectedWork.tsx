import { useState } from 'react';
import type { Module } from '../workspace/types';
import type { CaseStudy } from '../showcase/caseStudies';
import { caseStudies } from '../showcase/caseStudies';
import { ProjectArtwork } from './ProjectArtwork';
import { Icon, Modal } from './ui';

export function SelectedWork({ openDemo }: { openDemo: (module: Module) => void }) {
  const [study, setStudy] = useState<CaseStudy | null>(null);
  return (
    <section id="work" className="section-container work-section">
      <div className="section-heading">
        <div>
          <span className="eyebrow">SELECTED WORK</span>
          <h2>Four interface problems, explored.</h2>
        </div>
        <p>Explore the interface, then inspect the decisions and failure cases behind it.</p>
      </div>
      <div className="project-grid curated-projects">
        {caseStudies.map((item) => (
          <article className={`project-card project-${item.demo}`} key={item.id}>
            <button
              className="project-preview"
              aria-label={`Explore ${item.title}`}
              onClick={() => openDemo(item.demo)}
            >
              <ProjectArtwork id={item.artwork} />
              <span className="preview-open">
                <Icon name="plus" size={19} />
              </span>
            </button>
            <div className="project-body">
              <span className="project-category">{item.category}</span>
              <h3>{item.title}</h3>
              <p>{item.description}</p>
              <div className="tags">
                {item.skills.map((skill) => (
                  <span key={skill}>{skill}</span>
                ))}
              </div>
              <div className="case-study-actions">
                <button className="button primary small" onClick={() => openDemo(item.demo)}>
                  Try working demo
                </button>
                <button className="text-button" onClick={() => setStudy(item)}>
                  Read case study
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
      <div className="review-route">
        <div>
          <strong>A quick route through the work</strong>
          <p>
            Start with product comparison, try a messaging failure, then edit a campaign. The
            operations workspace shows how these patterns extend to a larger domain. All records are
            fictional.
          </p>
        </div>
        <div>
          <button className="button ghost small" onClick={() => openDemo('catalogue')}>
            Product comparison
          </button>
          <button className="button ghost small" onClick={() => openDemo('inbox')}>
            Messaging
          </button>
          <button className="button ghost small" onClick={() => openDemo('campaigns')}>
            Content editor
          </button>
          <button className="button ghost small" onClick={() => openDemo('schedule')}>
            Operations
          </button>
        </div>
      </div>
      <p className="demo-disclosure">
        <Icon name="shield" size={16} /> Sample records are used throughout these interactive
        examples. Employment history is below.
      </p>
      {study && (
        <Modal title={study.title} wide onClose={() => setStudy(null)}>
          <div className="case-study-content">
            <p className="case-study-origin">{study.experience}</p>
            <h3>The problem</h3>
            <p>{study.problem}</p>
            <h3>Implementation choices</h3>
            <ul>
              {study.decisions.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>What to try</h3>
            <ul>
              {study.checks.map((item) => (
                <li key={item}>{item}</li>
              ))}
            </ul>
            <h3>Boundaries</h3>
            <p>{study.limits}</p>
          </div>
          <div className="form-actions">
            <button
              className="button primary"
              onClick={() => {
                const id = study.demo;
                setStudy(null);
                openDemo(id);
              }}
            >
              Open this demo
            </button>
          </div>
        </Modal>
      )}
    </section>
  );
}

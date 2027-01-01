import type { Module } from '../workspace/types';
import { Icon } from './ui';
import { initials } from '../lib/format';
export function ProjectArtwork({ id }: { id: Module }) {
  if (id === 'catalogue')
    return (
      <div className="project-art catalogue" aria-hidden="true">
        <div className="art-window showcase-art">
          <div className="art-window-header">
            <Icon name="search" size={15} />
            <b>Tools for your next project</b>
          </div>
          <div className="art-products">
            {['Flowboard', 'Inkspace', 'Buildlane'].map((name, index) => (
              <div className="art-product" key={name}>
                <span>
                  <Icon name={['board', 'edit', 'code'][index]} size={15} />
                </span>
                <b>
                  {name}
                  <br />
                  Starter
                </b>
                <small>${[9, 15, 21][index]} / month</small>
              </div>
            ))}
          </div>
        </div>
      </div>
    );
  if (id === 'inbox' || id === 'campaigns')
    return (
      <div className={`project-art ${id}`} aria-hidden="true">
        <div className="art-window showcase-art">
          <div className="art-window-header">
            <Icon name={id === 'inbox' ? 'mail' : 'edit'} size={15} />
            <b>{id === 'inbox' ? 'Team inbox' : 'Campaign preview'}</b>
          </div>
          {id === 'inbox' ? (
            <div className="art-chat">
              <div className="art-chat-person">
                <span className="avatar">MS</span>
                <span>
                  Maya Shah<small>Workspace onboarding</small>
                </span>
              </div>
              <p>Can you help me invite my team?</p>
              <p className="art-chat-reply">Of course. Open Settings, then Team members.</p>
              <span className="art-chat-note">Internal note saved</span>
            </div>
          ) : (
            <div className="art-email">
              <span>WORKSPACE NOTES</span>
              <h4>
                Less admin.
                <br />
                More room for your work.
              </h4>
              <i />
              <i className="short" />
              <b>Explore the update</b>
            </div>
          )}
        </div>
      </div>
    );
  if (['schedule', 'reports', 'activity'].includes(id))
    return (
      <div className={`project-art ${id}`} aria-hidden="true">
        <div className="art-window extended-art">
          <div className="art-window-header">
            <Icon
              name={id === 'schedule' ? 'board' : id === 'reports' ? 'receipt' : 'shield'}
              size={15}
            />
            <b>
              {id === 'schedule'
                ? 'Today’s appointments'
                : id === 'reports'
                  ? 'Practice insights'
                  : 'Workspace activity'}
            </b>
          </div>
          {id === 'schedule' ? (
            <div className="art-agenda">
              {['09:30 / Maya Shah', '10:00 / Arjun Mehta', '11:00 / Rohan Desai'].map(
                (text, i) => (
                  <div key={text}>
                    <span>{text}</span>
                    <small>{['Booked', 'Checked in', 'In consultation'][i]}</small>
                  </div>
                ),
              )}
            </div>
          ) : id === 'reports' ? (
            <div className="art-chart">
              {[35, 68, 48, 85, 60, 95].map((height, i) => (
                <i key={i} style={{ height: `${height}%` }} />
              ))}
            </div>
          ) : (
            <div className="art-agenda">
              {['Appointment checked in', 'Payment recorded', 'Patient registered'].map((text) => (
                <div key={text}>
                  <Icon name="check" size={12} />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  return (
    <div className={`project-art ${id}`} aria-hidden="true">
      <div className="art-window">
        <div className="art-window-header">
          <span className="art-window-icon">
            <Icon
              name={id === 'patients' ? 'users' : id === 'tasks' ? 'board' : 'receipt'}
              size={15}
            />
          </span>
          <b>
            {id === 'patients'
              ? 'Patient directory'
              : id === 'tasks'
                ? 'Team workspace'
                : 'Invoice overview'}
          </b>
          <span className="art-pill">
            {id === 'patients' ? '+ Add patient' : id === 'tasks' ? 'Board view' : 'INV-1001'}
          </span>
        </div>
        {id === 'patients' ? (
          <div className="art-directory">
            <div className="art-search">
              <Icon name="search" size={12} /> Find a patient…
            </div>
            {['Maya Shah', 'Arjun Mehta', 'Leena Patel'].map((name, i) => (
              <div className="art-patient" key={name}>
                <span className={`avatar color-${i}`}>{initials(name)}</span>
                <span>
                  <b>{name}</b>
                  <small>Patient record</small>
                </span>
                <span className="art-status">Active</span>
              </div>
            ))}
          </div>
        ) : id === 'tasks' ? (
          <div className="art-board">
            {['To do', 'In progress', 'Done'].map((name, i) => (
              <div key={name}>
                <span>
                  {name}
                  <small>{i === 0 ? '2' : '1'}</small>
                </span>
                <div className="art-task">
                  <i className={`art-priority priority-${i}`} />
                  <b>{['Confirm follow-up', 'Consultation notes', 'Care guide'][i]}</b>
                  <span className="art-task-line" />
                  <div>
                    <span className="art-tag">{['High', 'Medium', 'Low'][i]}</span>
                    <span className={`tiny-avatar color-${i}`}>{['AD', 'PK', 'NP'][i]}</span>
                  </div>
                </div>
                {i === 0 && (
                  <div className="art-task second-task">
                    <span className="art-task-line" />
                    <span className="art-task-line short" />
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="art-invoice">
            <div className="art-invoice-total">
              <span>Total amount</span>
              <b>
                ₹2,000<span>.00</span>
              </b>
              <span className="art-status">Part paid</span>
            </div>
            <div className="art-invoice-item">
              <span>Consultation</span>
              <b>₹800</b>
            </div>
            <div className="art-invoice-item">
              <span>Dental cleaning</span>
              <b>₹1,200</b>
            </div>
            <div className="art-progress">
              <span />
            </div>
            <div className="art-invoice-balance">
              <span>₹1,000 received</span>
              <b>₹1,000 due</b>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

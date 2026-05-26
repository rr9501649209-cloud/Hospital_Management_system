import React from 'react';

const defaultStories = [
  {
    number: '2.1',
    title: 'Helping departments reduce queue pressure',
    copy: 'Coordinate patients, doctors, and front-desk teams from one operational view.',
    image:
      'https://images.unsplash.com/photo-1576091160550-2173dba999ef?auto=format&fit=crop&w=900&q=80',
  },
  {
    number: '3.4',
    title: 'Effortless patient handoffs and live updates',
    copy: 'Move each token through the care journey with clear status and priority signals.',
    image:
      'https://images.unsplash.com/photo-1587854692152-cbe660dbde88?auto=format&fit=crop&w=900&q=80',
  },
  {
    number: '4.8',
    title: 'Health teams expand in-house coordination',
    copy: 'Give doctors, receptionists, admins, and patients a calmer experience.',
    image:
      'https://images.unsplash.com/photo-1582750433449-648ed127bb54?auto=format&fit=crop&w=900&q=80',
  },
];

const InsightShowcase = ({
  eyebrow = 'Operations stories',
  title = 'Turning patient flow into impact',
  subtitle = 'A more visual way to understand queue movement, team readiness, and care delivery.',
  stories = defaultStories,
}) => {
  return (
    <section className="insight-band">
      <div className="container">
        <div className="mb-8 text-center text-white">
          <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-200">{eyebrow}</p>
          <h2 className="mt-2 text-2xl font-bold sm:text-3xl">{title}</h2>
          <p className="mx-auto mt-2 max-w-2xl text-sm text-blue-100">{subtitle}</p>
        </div>

        <div className="insight-grid">
          {stories.map((story, index) => (
            <article className={`insight-card stagger-${Math.min(index + 1, 4)}`} key={story.title}>
              <div className="insight-copy">
                <p className="text-xs font-bold text-blue-500">{story.number}</p>
                <h3>{story.title}</h3>
                <p>{story.copy}</p>
                <span className="insight-link">View details</span>
              </div>
              <img src={story.image} alt="" loading="lazy" />
            </article>
          ))}
        </div>
      </div>
    </section>
  );
};

export default InsightShowcase;

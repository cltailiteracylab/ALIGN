import { Link } from 'react-router-dom'
import { Icon } from '../ui'
import './Community.css'

const audiences = [
  {
    icon: 'GraduationCap',
    label: 'FOR LEARNERS',
    title: 'Learn, explore, and grow your AI literacy.',
    body: 'Whether you are just beginning to explore AI or already using it in your studies, the Community of Practice is a space to develop your understanding, exchange ideas, and navigate AI more thoughtfully.',
    benefits: [
      'Build a stronger understanding of AI and how it works',
      'Explore responsible and meaningful ways to use AI in learning',
      'Exchange experiences, questions, and ideas with others',
    ],
  },
  {
    icon: 'BookOpen',
    label: 'FOR EDUCATORS',
    title: 'Teach, integrate, and rethink learning.',
    body: 'For faculty, teachers, and educators exploring how AI fits into education. Connect with others, exchange teaching approaches, and reflect on how AI can support learning while keeping human judgment and educational goals at the center.',
    benefits: [
      'Explore AI integration in teaching and learning',
      'Exchange classroom practices, activities, and ideas',
      'Navigate AI-related teaching questions and challenges',
    ],
  },
]

const communityBenefits = [
  {
    icon: 'MessagesSquare',
    title: 'Exchange perspectives',
    body: 'Connect with people approaching AI from different experiences and share questions, ideas, and insights.',
  },
  {
    icon: 'Lightbulb',
    title: 'Learn through practice',
    body: 'Discover approaches others are exploring and reflect on how they can inform your own learning or teaching.',
  },
  {
    icon: 'UsersRound',
    title: 'Build connections',
    body: 'Be part of an ongoing conversation about AI literacy and its role in education.',
  },
  {
    icon: 'Compass',
    title: 'Keep developing',
    body: 'AI is constantly changing. Learn, reflect, and adapt alongside a community that is navigating it together.',
  },
]

export default function Community() {
  return (
    <div className="community-page mx-auto max-w-6xl space-y-12 px-4 py-12">

      {/* Hero */}
      <section className="community-hero rounded-3xl bg-navy px-7 py-14 text-white md:px-12">
        <p className="text-sm font-bold uppercase tracking-[.18em] text-[#f0b69c]">
          Connect · Exchange · Grow
        </p>

        <h1 className="mt-3 max-w-3xl text-4xl font-extrabold !text-white md:text-5xl">
          Community of Practice
        </h1>

        <p className="mt-5 max-w-2xl text-lg text-white/80">
          AI in education is an ongoing conversation. ALIGN brings learners
          and educators together to exchange ideas, share experiences, and
          explore thoughtful approaches to AI in learning and teaching.
        </p>

        <Link to="/login" className="community-hero-button">
          Join the community
          <Icon name="ArrowRight" size={16} />
        </Link>
      </section>

      {/* Two audience groups */}
      <section className="community-audience-section">
        <div className="community-section-heading">
          <p className="community-section-eyebrow">FIND YOUR PLACE</p>
          <h2>Who is the community for?</h2>
          <p>
            The Community of Practice brings together two groups with different
            experiences, goals, and perspectives on AI in education.
          </p>
        </div>

        <div className="community-audience-grid">
          {audiences.map((audience) => (
            <article key={audience.title} className="community-audience-card">
              <div className="community-audience-icon">
                <Icon name={audience.icon} size={28} />
              </div>

              <p className="community-audience-label">{audience.label}</p>

              <h3>{audience.title}</h3>

              <p className="community-audience-body">{audience.body}</p>

              <div className="community-audience-divider" />

              <p className="community-audience-benefits-title">
                WHAT YOU CAN GAIN
              </p>

              <ul>
                {audience.benefits.map((benefit) => (
                  <li key={benefit}>
                    <Icon name="Check" size={17} />
                    <span>{benefit}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </div>
      </section>

      {/* Benefits of joining */}
      <section className="community-benefits-section">
        <div className="community-section-heading">
          <p className="community-section-eyebrow">WHY JOIN?</p>
          <h2>More than just a place to explore AI.</h2>
          <p>
            Learning about AI doesn't have to happen alone. Joining the
            community creates space for ongoing exchange, reflection,
            and shared learning.
          </p>
        </div>

        <div className="community-benefits-grid">
          {communityBenefits.map((benefit) => (
            <article key={benefit.title} className="community-value-card">
              <Icon name={benefit.icon} size={27} />

              <h3>{benefit.title}</h3>

              <p>{benefit.body}</p>
            </article>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="community-cta grid items-center gap-8 rounded-3xl p-8 md:grid-cols-2 md:p-10">
        <div>
          <p className="text-sm font-bold uppercase tracking-widest text-clay">
            BE PART OF THE CONVERSATION
          </p>

          <h2 className="mt-2 text-3xl font-bold">
            Learning is better when it's shared.
          </h2>

          <p className="mt-3 text-mute">
            Join learners and educators exploring AI literacy, exchanging
            ideas, and shaping how AI is approached in education.
          </p>
        </div>

        <div className="community-cta-actions">
          <Link className="btn-p" to="/login">
            Join the community
          </Link>

          <Link className="btn-s" to="/repository">
            Explore the repository
          </Link>

          <Link className="btn-s" to="/about">
            Learn about ALIGN
          </Link>
        </div>
      </section>

    </div>
  )
}
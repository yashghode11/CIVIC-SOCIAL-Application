
import { Link } from "react-router-dom";
import { motion } from "motion/react";
import {
  ArrowUpRight,
  ArrowRight,
  Menu,
  MapPin,
} from "lucide-react";

function Home() {
  return (
    <main className="min-h-screen overflow-hidden bg-[#F3F5F1] text-[#17221D]">

      {/* Navigation */}
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between border-b border-[#DCE2DA] px-6 py-5 md:px-12 lg:px-16">

        <Link to="/" className="font-display text-2xl font-bold tracking-[-1.5px]">
          CIVIC<span className="text-[#719078]">.</span>SOCIAL
        </Link>

        <div className="hidden items-center gap-9 text-[11px] font-semibold uppercase tracking-[1.5px] md:flex">
          <a href="#about" className="transition hover:text-[#719078]">About</a>
          <a href="#process" className="transition hover:text-[#719078]">How it works</a>
          <a href="#impact" className="transition hover:text-[#719078]">Our impact</a>
        </div>

        <div className="flex items-center gap-5">
          <Link
            to="/login"
            className="hidden text-sm font-semibold hover:text-[#719078] sm:block"
          >
            Login
          </Link>

          <Link
            to="/register"
            className="group flex items-center gap-3 bg-[#315C45] px-5 py-3 text-xs font-semibold uppercase tracking-wider text-white transition hover:bg-[#244733]"
          >
            Get started
            <ArrowUpRight size={16} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
          </Link>
        </div>
      </nav>

      {/* Hero heading */}
      <section className="mx-auto max-w-[1440px] px-6 pb-8 pt-14 md:px-12 md:pt-20 lg:px-16">

        <motion.div
          initial={{ opacity: 0, y: 25 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7 }}
        >
          <div className="mb-5 flex items-center gap-3">
            <span className="h-[2px] w-8 bg-[#719078]" />
            <p className="text-[10px] font-bold uppercase tracking-[3px] text-[#61746A]">
              Civic participation / Urban living
            </p>
          </div>

          <h1 className="font-display text-[clamp(3.2rem,8vw,8rem)] font-bold uppercase leading-[0.88] tracking-[-0.075em]">
            BETTER STREETS
            <br />
            <span className="text-[#719078]">BETTER</span> LIVING.
          </h1>

          <div className="mt-8 flex flex-col justify-between gap-6 md:flex-row md:items-end">
            <p className="max-w-[460px] text-sm leading-7 text-[#69756D] md:text-base">
              A shared platform for people who care about their cities.
              Report civic issues, follow their progress, and help create
              better neighbourhoods.
            </p>

            <Link
              to="/register"
              className="group flex w-fit items-center gap-4 border-b border-[#315C45] pb-2 text-sm font-bold uppercase tracking-wider text-[#315C45]"
            >
              Make a difference
              <ArrowUpRight size={18} className="transition-transform group-hover:translate-x-1 group-hover:-translate-y-1" />
            </Link>
          </div>
        </motion.div>
      </section>

      {/* Editorial image grid */}
      <section className="mx-auto grid max-w-[1440px] grid-cols-1 gap-3 px-6 pb-16 md:grid-cols-12 md:px-12 lg:px-16">

        {/* Main architectural image */}
        <motion.div
          initial={{ opacity: 0, y: 30 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.2 }}
          className="relative min-h-[360px] overflow-hidden md:col-span-8 md:min-h-[530px]"
        >
          <img
            src="https://images.unsplash.com/photo-1511818966892-d7d671e672a2?auto=format&fit=crop&w=1800&q=85"
            alt="Contemporary urban architecture"
            className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 hover:scale-[1.03]"
          />

          <div className="absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-black/5" />

          <div className="absolute left-6 top-6 flex items-center gap-2 bg-[#F3F5F1] px-3 py-2 text-[10px] font-bold uppercase tracking-widest text-[#315C45]">
            <MapPin size={13} />
            Community / City
          </div>

          <div className="absolute bottom-7 left-7 right-7 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-[10px] font-semibold uppercase tracking-[2px] text-white/80">
                A better neighbourhood starts here
              </p>
              <h2 className="font-display text-3xl font-bold uppercase leading-tight text-white md:text-5xl">
                Your city.
                <br />
                Your responsibility.
              </h2>
            </div>

            <Link
              to="/register"
              aria-label="Report an issue"
              className="flex h-12 w-12 shrink-0 items-center justify-center bg-[#78C936] text-[#17221D] transition hover:bg-white"
            >
              <ArrowUpRight size={23} />
            </Link>
          </div>
        </motion.div>

        {/* Editorial side panels */}
        <div className="grid grid-cols-1 gap-3 md:col-span-4">

          <motion.div
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.35 }}
            className="flex min-h-[230px] flex-col justify-between bg-[#DCE4DA] p-7 md:min-h-0"
          >
            <p className="text-[10px] font-bold uppercase tracking-[2px] text-[#61746A]">
              01 / The idea
            </p>

            <div>
              <h2 className="font-display text-3xl font-bold uppercase leading-tight tracking-tight">
                A city is
                <br />
                built by
                <br />
                <span className="text-[#719078]">everyone.</span>
              </h2>

              <p className="mt-4 max-w-[280px] text-sm leading-6 text-[#56675D]">
                Every citizen deserves a voice in making their neighbourhood better.
              </p>
            </div>

            <Link
              to="/register"
              className="mt-7 flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#315C45]"
            >
              Join the community <ArrowUpRight size={15} />
            </Link>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 25 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.8, delay: 0.5 }}
            className="relative min-h-[250px] overflow-hidden md:min-h-0"
          >
            <img
              src="https://images.unsplash.com/photo-1518005020951-eccb494ad742?auto=format&fit=crop&w=1000&q=85"
              alt="Modern urban building"
              className="absolute inset-0 h-full w-full object-cover"
            />

            <div className="absolute inset-0 bg-black/20" />

            <div className="absolute bottom-6 left-6 text-white">
              <p className="text-[10px] font-semibold uppercase tracking-[2px]">
                02 / Take action
              </p>
              <h3 className="mt-2 font-display text-2xl font-bold uppercase">
                Notice it.
                <br />
                Report it.
              </h3>
            </div>
          </motion.div>

        </div>
      </section>

      {/* How it works */}
      <section id="process" className="border-y border-[#DCE2DA] bg-white px-6 py-16 md:px-12 lg:px-16">

        <div className="mx-auto max-w-[1280px]">
          <div className="mb-12 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <p className="mb-3 text-[10px] font-bold uppercase tracking-[3px] text-[#719078]">
                A simple process
              </p>
              <h2 className="font-display text-4xl font-bold uppercase tracking-tight md:text-5xl">
                From concern
                <br />
                to change.
              </h2>
            </div>

            <p className="max-w-sm text-sm leading-7 text-[#69756D]">
              Turning everyday observations into meaningful civic action
              through a transparent reporting process.
            </p>
          </div>

          <div className="grid grid-cols-1 border-t border-[#DCE2DA] md:grid-cols-3">
            {[
              {
                number: "01",
                title: "Notice",
                description: "Spot an issue affecting your street or neighbourhood."
              },
              {
                number: "02",
                title: "Report",
                description: "Share its details, photographs and location."
              },
              {
                number: "03",
                title: "Resolve",
                description: "Follow the progress until the issue is addressed."
              }
            ].map((item) => (
              <div key={item.number} className="border-b border-[#DCE2DA] py-8 md:border-b-0 md:border-r md:px-7 md:first:pl-0 last:border-r-0">
                <p className="mb-7 font-display text-sm font-bold text-[#719078]">
                  / {item.number}
                </p>

                <h3 className="font-display text-3xl font-bold uppercase">
                  {item.title}
                </h3>

                <p className="mt-3 max-w-xs text-sm leading-7 text-[#69756D]">
                  {item.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section id="about" className="mx-auto max-w-[1440px] px-6 py-20 md:px-12 lg:px-16">
        <div className="flex flex-col justify-between gap-8 md:flex-row md:items-center">
          <div>
            <p className="mb-3 text-[10px] font-bold uppercase tracking-[3px] text-[#719078]">
              The city belongs to all of us
            </p>

            <h2 className="font-display text-4xl font-bold uppercase leading-tight tracking-tight md:text-6xl">
              CHANGE STARTS
              <br />
              <span className="text-[#719078]">WITH YOU.</span>
            </h2>
          </div>

          <Link
            to="/register"
            className="group flex w-fit items-center gap-5 bg-[#315C45] px-7 py-5 text-sm font-bold uppercase tracking-wider text-white transition hover:bg-[#244733]"
          >
            Report an issue
            <ArrowRight size={19} className="transition-transform group-hover:translate-x-1" />
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-[#DCE2DA] px-6 py-7 md:px-12 lg:px-16">
        <div className="mx-auto flex max-w-[1440px] flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <p className="font-display text-lg font-bold tracking-tight">
            CIVIC<span className="text-[#719078]">.</span>SOCIAL
          </p>

          <p className="text-xs text-[#7B857D]">
            Building better communities, together.
          </p>

          <p className="text-xs text-[#7B857D]">
            © 2026 Civic Social
          </p>
        </div>
      </footer>

    </main>
  );
}

export default Home;

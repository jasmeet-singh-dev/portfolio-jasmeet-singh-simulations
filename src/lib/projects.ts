export type Project = {
  slug: string;
  title: string;
  short: string;
  tags: string[];
  /** "project": renewed code with checked results; "demo": browser demo of the method, project being reworked */
  status: "project" | "demo";
  /** public repository */
  code?: string;
};

export const PROJECTS: Project[] = [
  {
    slug: "nbody",
    title: "Gravitational N-body simulation",
    short: "Symplectic integrators, Barnes-Hut and P3M for large N, real solar-system data, and a study of whether the solar system is stable.",
    tags: ["Python", "Numba", "Barnes-Hut", "Wisdom-Holman", "three.js"],
    status: "project",
    code: "https://github.com/jasmeet-singh-1801/N-Body_Gravitational_Body_Simulation",
  },
  {
    slug: "turing",
    title: "Turing patterns",
    short: "Two chemicals that react and diffuse at different speeds organise themselves into spots, stripes and mazes.",
    tags: ["reaction-diffusion", "Gray-Scott", "finite differences"],
    status: "demo",
  },
  {
    slug: "fluid",
    title: "Incompressible Navier-Stokes",
    short: "A 2D fluid with semi-Lagrangian advection and a pressure projection; stir it, or heat it from below to get convection cells.",
    tags: ["CFD", "projection method", "Rayleigh-Bénard"],
    status: "demo",
  },
  {
    slug: "md",
    title: "Molecular dynamics of liquid water",
    short: "Flexible water from scratch with particle-mesh Ewald electrostatics, checked property by property against the published SPC/Fw model.",
    tags: ["Python", "Numba", "PME", "SPC/Fw water", "three.js"],
    status: "project",
  },
];

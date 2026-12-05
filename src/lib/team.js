/**
 * "Our team" on the About page.
 * Names and bios of the Director and Programs Coordinator come from AHC's draft site.
 * TODO(client): replace the remaining `name: null`, and add `photo` (a key from
 * images-manifest.json) once photos exist.
 * Entries with name: null show "Name to come" and a "Profile coming soon" label, so
 * nothing here is presented as a real person until it is filled in.
 */
export const TEAM = [
  {
    role: "Director",
    name: "Dr. John Bosco (PhD)",
    photo: "director-01-official-headshot",
    bio: "Leads AHC's tuition, digital skills and community work, working with tutors, volunteers and partners.",
  },
  {
    role: "Programs Coordinator",
    name: "Francis Kiingati",
    bio: "Coordinates AHC's programs, from class schedules and learners to digital skills training, content and community activities.",
  },
  {
    role: "Software Engineer",
    name: null,
    bio: "Builds and looks after the AHC website and the Tech Hub's software projects, and helps learners take their first steps in coding.",
  },
];

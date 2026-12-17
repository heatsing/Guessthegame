/**
 * Original instrumental arrangements of traditional and public-domain melodies.
 * Notes are hand-entered MIDI-style pitch names + beat lengths, not samples or
 * transcriptions of third-party recordings. Keep this pool limited to compositions
 * published long before modern copyright terms; do not add commercial recordings
 * without the necessary music rights.
 */
export type Song = {
  id: string;
  title: string;
  credit: string;
  category: "Traditional" | "Classical" | "Holiday";
  aliases?: readonly string[];
  bpm: number;
  melody: string;
};

export const songs: readonly Song[] = [
  { id: "twinkle", title: "Twinkle, Twinkle, Little Star", credit: "Traditional French melody", category: "Traditional", aliases: ["Twinkle Twinkle", "Ah vous dirai-je maman"], bpm: 120, melody: "C4 C4 G4 G4 A4 A4 G4:2 F4 F4 E4 E4 D4 D4 C4:2 G4 G4 F4 F4 E4 E4 D4:2 G4 G4 F4 F4 E4 E4 D4:2" },
  { id: "birthday", title: "Happy Birthday to You", credit: "Mildred and Patty Hill", category: "Traditional", aliases: ["Happy Birthday"], bpm: 126, melody: "G4:.5 G4:.5 A4 G4 C5 B4:2 G4:.5 G4:.5 A4 G4 D5 C5:2 G4:.5 G4:.5 G5 E5 C5 B4 A4:2 F5:.5 F5:.5 E5 C5 D5 C5:3" },
  { id: "bells", title: "Jingle Bells", credit: "James Lord Pierpont (1857)", category: "Holiday", bpm: 132, melody: "E4 E4 E4:2 E4 E4 E4:2 E4 G4 C4 D4 E4:4 F4 F4 F4 F4 F4 E4 E4 E4 G4 G4 F4 D4 C4:3" },
  { id: "macdonald", title: "Old MacDonald Had a Farm", credit: "Traditional", category: "Traditional", aliases: ["Old McDonald", "Old MacDonald"], bpm: 138, melody: "G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:2 D4 D4 G4 G4 G4 D4 E4 E4 D4:2 B4 B4 A4 A4 G4:2" },
  { id: "mary", title: "Mary Had a Little Lamb", credit: "Traditional", category: "Traditional", bpm: 124, melody: "E4 D4 C4 D4 E4 E4 E4:2 D4 D4 D4:2 E4 G4 G4:2 E4 D4 C4 D4 E4 E4 E4 E4 D4 D4 E4 D4 C4:2" },
  { id: "jacques", title: "Frère Jacques", credit: "Traditional French round", category: "Traditional", aliases: ["Frere Jacques", "Are You Sleeping", "Brother John"], bpm: 120, melody: "C4 D4 E4 C4 C4 D4 E4 C4 E4 F4 G4:2 E4 F4 G4:2 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 G4:.5 A4:.5 G4:.5 F4:.5 E4 C4 C4 G3 C4:2" },
  { id: "london", title: "London Bridge Is Falling Down", credit: "Traditional", category: "Traditional", aliases: ["London Bridge"], bpm: 120, melody: "G4 A4 G4 F4 E4 F4 G4:2 D4 E4 F4:2 E4 F4 G4:2 G4 A4 G4 F4 E4 F4 G4:2 D4:2 G4:2 E4 C4:3" },
  { id: "row", title: "Row, Row, Row Your Boat", credit: "Traditional round", category: "Traditional", aliases: ["Row Row Row Your Boat"], bpm: 102, melody: "C4:1.5 C4:1.5 C4 D4:.5 E4:1.5 E4 D4:.5 E4 F4:.5 G4:3 C5:.5 C5:.5 C5:.5 G4:.5 G4:.5 G4:.5 E4:.5 E4:.5 E4:.5 C4:.5 C4:.5 C4:.5 G4 F4 E4 D4 C4:3" },
  { id: "auld", title: "Auld Lang Syne", credit: "Traditional Scottish melody", category: "Traditional", bpm: 101, melody: "G3 C4:1.5 C4:.5 C4 E4 D4:1.5 C4:.5 D4 E4 C4:1.5 C4:.5 E4 G4 A4:3 A4 G4:1.5 E4:.5 E4 C4 D4:1.5 C4:.5 D4 E4 C4:1.5 A3:.5 A3 G3 C4:3" },
  { id: "grace", title: "Amazing Grace", credit: "Traditional hymn tune NEW BRITAIN", category: "Traditional", bpm: 100, melody: "G3 C4:2 E4:.5 C4:.5 E4:2 D4 C4:2 A3 G3:2 G3 C4:2 E4:.5 C4:.5 E4:2 D4 G4:4 E4 G4:.5 E4:.5 G4 E4 C4:2 A3 C4:.5 A3:.5 G3:2" },
  { id: "green", title: "Greensleeves", credit: "Traditional English melody", category: "Traditional", aliases: ["What Child Is This"], bpm: 108, melody: "A3 C4:2 D4 E4:1.5 F4:.5 E4 D4:2 B3 G3:1.5 A3:.5 B3 C4:2 A3 A3:1.5 G#3:.5 A3 B3:2 G#3 E3:2 A3 C4:2 D4 E4:1.5 F4:.5 E4" },
  { id: "joy", title: "Ode to Joy", credit: "Ludwig van Beethoven, Symphony No. 9 (1824)", category: "Classical", aliases: ["Beethoven Symphony 9", "Ode an die Freude"], bpm: 129, melody: "E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 E4:1.5 D4:.5 D4:2 E4 E4 F4 G4 G4 F4 E4 D4 C4 C4 D4 E4 D4:1.5 C4:.5 C4:2" },
  { id: "fifth", title: "Beethoven's Fifth Symphony", credit: "Ludwig van Beethoven (1808)", category: "Classical", aliases: ["Beethoven 5", "Symphony No. 5", "Beethoven Symphony No 5"], bpm: 150, melody: "G4:.5 G4:.5 G4:.5 Eb4:3 F4:.5 F4:.5 F4:.5 D4:3 G4:.5 G4:.5 G4:.5 Eb4:2 Ab4:.5 Ab4:.5 Ab4:.5 G4:2" },
  { id: "elise", title: "Für Elise", credit: "Ludwig van Beethoven (1810)", category: "Classical", aliases: ["Fur Elise", "For Elise"], bpm: 160, melody: "E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:1.5 C4:.5 E4:.5 A4:.5 B4:1.5 E4:.5 G#4:.5 B4:.5 C5:1.5 E5:.5 D#5:.5 E5:.5 D#5:.5 E5:.5 B4:.5 D5:.5 C5:.5 A4:2" },
  { id: "canon", title: "Canon in D", credit: "Johann Pachelbel", category: "Classical", aliases: ["Pachelbel Canon", "Pachelbel Canon in D"], bpm: 92, melody: "F#5:2 E5:2 D5:2 C#5:2 B4:2 A4:2 B4:2 C#5:2 D5:2 C#5:2 B4:2 A4:2 G4:2 F#4:2 G4:2 E5:2" },
  { id: "brahms", title: "Brahms' Lullaby", credit: "Johannes Brahms (1868)", category: "Classical", aliases: ["Lullaby", "Wiegenlied"], bpm: 112, melody: "E4:.5 E4:.5 G4:1.5 E4:.5 E4 G4:2 E4 G4 C5 B4 A4:2 A4 G4 F4 G4 A4 G4:2 F4 F4 E4 D4 E4 C4:3" },
  { id: "saints", title: "When the Saints Go Marching In", credit: "Traditional spiritual", category: "Traditional", aliases: ["The Saints Go Marching In"], bpm: 128, melody: "C4 E4 F4 G4:3 R C4 E4 F4 G4:3 R C4 E4 F4 G4:2 E4 C4 E4 D4:3 E4 E4 D4 C4:2 C4 E4 G4 G4 F4:2 F4 E4 F4 G4:2 E4 D4 C4:3" },
  { id: "yankee", title: "Yankee Doodle", credit: "Traditional", category: "Traditional", bpm: 132, melody: "C4 C4 D4 E4 C4 E4 D4 G3 C4 C4 D4 E4 C4 B3:2 C4 C4 D4 E4 F4 E4 D4 C4 B3 G3 A3 B3 C4 C4:2" },
  { id: "susanna", title: "Oh! Susanna", credit: "Stephen Foster (1848)", category: "Traditional", aliases: ["Oh Susanna", "O Susanna"], bpm: 132, melody: "C4:.5 D4:.5 E4 G4 G4 A4 G4 E4 C4 D4 E4 E4 D4 C4 D4:2 C4:.5 D4:.5 E4 G4 G4 A4 G4 E4 C4 D4 E4 E4 D4 D4 C4:2" },
  { id: "bonnie", title: "My Bonnie Lies Over the Ocean", credit: "Traditional Scottish song", category: "Traditional", aliases: ["My Bonnie"], bpm: 112, melody: "G3 E4 D4 C4 D4 C4 A3 G3 E4:3 G3 E4 D4 C4 C4 B3 C4 D4:3 G3 E4 D4 C4 D4 C4 A3 G3 E4:3 F4 E4 D4 C4 D4 G3 B3 C4:3" },
  { id: "camptown", title: "Camptown Races", credit: "Stephen Foster (1850)", category: "Traditional", bpm: 142, melody: "G4 G4 E4 G4 A4 G4 E4:2 E4 D4 E4 D4 C4:2 G4 G4 E4 G4 A4 G4 E4:2 E4 D4 E4 D4 C4:3" },
  { id: "silent", title: "Silent Night", credit: "Franz Xaver Gruber (1818)", category: "Holiday", aliases: ["Stille Nacht"], bpm: 92, melody: "G4:1.5 A4:.5 G4 E4:3 G4:1.5 A4:.5 G4 E4:3 D5:2 D5 B4:3 C5:2 C5 G4:3 A4:2 A4 C5:1.5 B4:.5 A4 G4:1.5 A4:.5 G4 E4:3" },
  { id: "deck", title: "Deck the Halls", credit: "Traditional Welsh melody", category: "Holiday", aliases: ["Deck the Hall"], bpm: 140, melody: "G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2 G4:1.5 F4:.5 E4 D4 C4 D4 E4 C4 D4:.5 E4:.5 F4:.5 D4:.5 E4:1.5 D4:.5 C4 B3 C4:2" },
  { id: "wish", title: "We Wish You a Merry Christmas", credit: "Traditional English carol", category: "Holiday", bpm: 144, melody: "G3 C4 C4 D4 C4 B3 A3 A3 A3 D4 D4 E4 D4 C4 B3 G3 G3 E4 E4 F4 E4 D4 C4 A3 G3 G3 A3 D4 B3 C4:2" },
  { id: "tree", title: "O Christmas Tree", credit: "Traditional German melody", category: "Holiday", aliases: ["O Tannenbaum"], bpm: 114, melody: "G3 C4:1.5 C4:.5 C4 D4:1.5 E4:.5 E4 E4 D4 E4 F4 B3 D4 C4:2 G3 C4:1.5 C4:.5 C4 D4:1.5 E4:.5 E4 E4 D4 E4 F4 B3 D4 C4:2" },
  { id: "hark", title: "Hark! The Herald Angels Sing", credit: "Felix Mendelssohn (1840 melody)", category: "Holiday", aliases: ["Hark the Herald Angels Sing"], bpm: 120, melody: "C4 F4 F4 E4 F4 A4 A4 G4 C5 C5 C5:1.5 Bb4:.5 A4 G4 A4:2 C4 F4 F4 E4 F4 A4 A4 G4 C5 G4 G4:1.5 E4:.5 E4 D4 C4:2" },
  { id: "scarborough", title: "Scarborough Fair", credit: "Traditional English ballad melody", category: "Traditional", bpm: 94, melody: "A3 A3 E4 E4 E4 B3 C4 B3 A3:3 E4 G4 A4 G4 F4 E4 D4 E4:3 A3 A4 A4 G4 E4 F4 E4 D4 C4 D4 B3 A3:3" },
  { id: "entertainer", title: "The Entertainer", credit: "Scott Joplin (1902)", category: "Classical", aliases: ["Scott Joplin The Entertainer"], bpm: 122, melody: "D4:.5 D#4:.5 E4 C5:.5 E4:.5 C5 E4:.5 C5:2 C5:.5 D5:.5 D#5:.5 E5:.5 C5:.5 D5 E5:.5 B4:.5 D5 C5:2 D4:.5 D#4:.5 E4 C5:.5 E4:.5 C5 E4:.5 C5:2" },
  { id: "danny", title: "Danny Boy", credit: "Traditional Londonderry Air", category: "Traditional", aliases: ["Londonderry Air"], bpm: 88, melody: "G3 C4 D4 E4 F4 E4 F4 A4 G4 E4 C4:2 E4 F4 G4 A4 B4 A4 G4 E4 G4:3 G4 A4 B4 C5:2 B4 A4 G4 A4 G4 E4 C4:3" },
  { id: "weasel", title: "Pop Goes the Weasel", credit: "Traditional English tune", category: "Traditional", bpm: 150, melody: "C4 C4 D4 D4 E4 G4 E4 C4 G3 C4 C4 D4 D4 E4 C4:2 C4 C4 D4 D4 E4 G4 E4 C4 R A4 D4 F4 E4 C4:2" },
  { id: "battle", title: "Battle Hymn of the Republic", credit: "Traditional tune, John Brown's Body", category: "Traditional", aliases: ["Glory Glory Hallelujah", "John Brown's Body"], bpm: 124, melody: "G4 G4 G4 G4 G4 E4 C4 D4 E4 F4 G4:2 G4 G4 E4 C4 E4 D4 C4:2 G4 G4 G4 G4 G4 E4 C4 D4 E4 F4 G4:2" },
  { id: "bridal", title: "Bridal Chorus", credit: "Richard Wagner (1850)", category: "Classical", aliases: ["Here Comes the Bride", "Wagner Wedding March"], bpm: 110, melody: "G3 C4:1.5 C4:.5 C4:2 G3 D4:1.5 B3:.5 C4:2 G3 C4:1.5 F4:.5 E4:2 C4 D4:1.5 C4:.5 B3 D4 G3:2" },
  { id: "morning", title: "Morning Mood", credit: "Edvard Grieg (1875)", category: "Classical", aliases: ["Peer Gynt Morning Mood"], bpm: 90, melody: "G4 E4 D4 C4 D4 E4 G4 E4 D4 C4 D4:.5 E4:.5 D4:.5 E4:.5 G4 E4 G4 A4 E4 A4 G4 E4 D4 C4:3" },
  { id: "mountain", title: "In the Hall of the Mountain King", credit: "Edvard Grieg (1875)", category: "Classical", aliases: ["Mountain King", "Peer Gynt"], bpm: 126, melody: "B3 C#4 D4 E4 F#4 D4 F#4:2 F4 C#4 F4:2 E4 C4 E4:2 B3 C#4 D4 E4 F#4 D4 F#4 B4 A4 F#4 D4 F#4 A4:2" },
  { id: "tell", title: "William Tell Overture", credit: "Gioachino Rossini (1829), finale", category: "Classical", aliases: ["William Tell Finale", "Lone Ranger Theme"], bpm: 150, melody: "G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 G4:.5 G4:.5 G4 C5 D5 E5:.5 E5:.5 E5 E5:.5 E5:.5 E5 E5:.5 E5:.5 E5 C5 E5 G5:2" },
];

export const songById = new Map(songs.map((song) => [song.id, song]));

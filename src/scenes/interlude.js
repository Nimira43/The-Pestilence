// An interlude between scenes: the weeks passing, told by the feasts of the church year.
// Each entry appears in turn, like lines added to a calendar. Enter goes on.

import { rollPeriod, markDead, markRecovered, headOfHousehold, placeOf, NAMES, IS_MALE } from '../core/state.js'
import { VIEW_W, VIEW_H } from '../core/display.js'
import { FONT } from '../core/fonts.js'
import { palette, withAlpha } from '../core/palette.js'
import { input } from '../core/input.js'
import { createRain } from '../world/rain.js'
import { wrap } from '../ui/text.js'

const STEP = 1.6 // seconds between entries

export function createInterlude({ heading, entries, onDone, rain: raining = true }) {
  let t = 0
  const rain = createRain(200)
  const shown = () => Math.min(entries.length, Math.floor(t / STEP) + 1)

  return {
    update(dt) {
      t += dt
      rain.update(dt)
      const all = shown() >= entries.length
      if (input.pressed('Enter') || input.pressed('Space')) {
        if (all && t > entries.length * STEP - 0.5) onDone()
        else t = entries.length * STEP // show everything at once
      }
    },

    draw(ctx) {
      const parchment = palette.get('parchment')
      const dim = palette.get('parchment-dark')
      ctx.fillStyle = '#0e0c0a'
      ctx.fillRect(0, 0, VIEW_W, VIEW_H)
      if (raining) rain.draw(ctx, 0.14)

      ctx.textAlign = 'center'
      ctx.fillStyle = parchment
      ctx.font = `64px ${FONT.title}`
      ctx.fillText(heading, VIEW_W / 2, 100)
      ctx.strokeStyle = withAlpha(dim, 0.6)
      ctx.beginPath()
      ctx.moveTo(VIEW_W / 2 - 180, 126)
      ctx.lineTo(VIEW_W / 2 + 180, 126)
      ctx.stroke()
      ctx.textAlign = 'left'

      // the calendar: feast on the left, what happened on the right. A long page closes up
      // the gaps between entries so the last one never runs into the footer.
      // a long page first closes up the gaps, then steps the type down a size, so the last
      // entry never runs into the footer and no entry overlaps the next
      const room = VIEW_H - 78 - 168
      let size = 20
      let lineH = 25
      let wrapped, need
      for (;;) {
        ctx.font = `${size}px ${FONT.body}`
        wrapped = entries.map((e) => wrap(ctx, e.text, 480))
        need = wrapped.reduce((sum, ls) => sum + Math.max(38, ls.length * lineH + 12), 0)
        if (need <= room || size <= 15) break
        size -= 1
        lineH -= 1
      }
      const spare = Math.max(0, room - need)
      const gap = 12 + Math.min(14, spare / entries.length)
      let y = need > room - 40 ? 168 : 180
      const n = shown()
      for (let k = 0; k < n; k++) {
        const e = entries[k]
        const age = t - k * STEP
        ctx.globalAlpha = Math.min(1, age / 0.8)
        ctx.fillStyle = e.mark ? palette.get('rushlight') : dim
        ctx.font = `21px ${FONT.heading}`
        ctx.textAlign = 'right'
        ctx.fillText(e.feast, 330, y)
        ctx.font = `italic 14px ${FONT.heading}`
        ctx.fillStyle = withAlpha(dim, 0.7)
        ctx.fillText(e.date, 330, y + 20)
        ctx.textAlign = 'left'
        ctx.fillStyle = e.mark ? palette.get('rushlight') : e.sick ? '#d9a28a' : parchment
        ctx.font = `${size}px ${FONT.body}`
        const lines = wrapped[k]
        lines.forEach((l, j) => ctx.fillText(l, 362, y + j * lineH))
        y += Math.max(38, lines.length * lineH + gap)
      }
      ctx.globalAlpha = 1

      if (n >= entries.length && t > entries.length * STEP - 0.5) {
        ctx.textAlign = 'center'
        ctx.globalAlpha = 0.5 + 0.3 * Math.sin(t * 2.2)
        ctx.fillStyle = parchment
        ctx.font = `italic 17px ${FONT.heading}`
        ctx.fillText('Enter to go on', VIEW_W / 2, VIEW_H - 36)
        ctx.globalAlpha = 1
        ctx.textAlign = 'left'
      }
    },
  }
}

// Midsummer to St Bartholomew, 1348.
// Fact: the rains of 1348; Lammas loaves of the first wheat blessed in church; the pestilence
// in Bristol around the Assumption. Reasoned: hay spoiling in a wet summer. Story: the rest.
export const WEEKS_OF_RAIN = {
  heading: 'The Weeks of Rain',
  entries: [
    {
      feast: 'Midsummer',
      date: '24 June 1348',
      text: 'Walter and Thomas ride home from Fillongley, wet to the skin.',
    },
    {
      feast: 'St Swithun',
      date: '15 July',
      text: 'Still the rain. The hay lies spoiling in the Arden meadows.',
    },
    {
      feast: 'Lammas',
      date: '1 August',
      text: 'Loaves of the first wheat, small and grey, are blessed at St Michael\u2019s.',
    },
    {
      feast: 'The Assumption',
      date: '15 August',
      text: 'Far to the south-west, in Bristol, men begin to die.',
      mark: true,
    },
    {
      feast: 'St Bartholomew',
      date: '24 August',
      text: 'Roger le Deyster sends word to Little Park Street: come and see about the blue cloth.',
    },
  ],
}

// Michaelmas to Martinmas, 1348.
// Fact: rain on into the winter of 1348; the pestilence in London around All Saints, many dying
// daily; Martinmas as the season for killing and salting beasts. Story: the rest. Maud's
// "fever in Spon Street" is Story, set where Gooder's figures hint at the first deaths that autumn.
export const MICHAELMAS_TO_MARTINMAS = {
  heading: 'The Turning of the Year',
  entries: [
    {
      feast: 'Michaelmas',
      date: '29 September 1348',
      text: 'Rents and debts fall due. Roger\u2019s blue cloth is still not dry.',
    },
    {
      feast: 'St Luke',
      date: '18 October',
      text: 'Maud says there is a fever in Spon Street: old folk, and little ones. Every autumn has its fevers.',
    },
    {
      feast: 'All Saints',
      date: '1 November',
      text: 'In London, the pestilence takes many lives every day.',
      mark: true,
    },
    {
      feast: 'Martinmas',
      date: '11 November',
      text: 'Beasts are killed and salted for the winter. The gild of St Mary gathers at its hall in Bayley Lane.',
    },
  ],
}

// Martinmas to Christmas, 1348. The entries change with where the children are.
// Reasoned: the quiet winter in Coventry (Gooder); the rain ending at Christmas (the chronicle's
// "from Midsummer to Christmas"). Story: the rest.
export function adventInterlude(household) {
  const away = household.flags.children === 'fillongley'
  return {
    heading: 'Advent',
    entries: [
      {
        feast: 'Advent Sunday',
        date: '30 November 1348',
        text: away
          ? 'The children are at Fillongley. Margery\u2019s stool stands empty by the hearth.'
          : 'The children stay at home. Alice watches the road.',
      },
      {
        feast: 'St Nicholas',
        date: '6 December',
        text: 'No word of the pestilence nearer than London. No new graves at St Michael\u2019s.',
      },
      {
        feast: 'St Thomas',
        date: '21 December',
        text: 'The shortest day. Edith says it has passed Coventry by.',
      },
      {
        feast: 'Christmas Eve',
        date: '24 December',
        text: 'The rain that began at Midsummer stops at last. In the night, it freezes.',
        mark: true,
      },
    ],
  }
}

// Twelfth Night to Candlemas, 1349. The first entry follows the Christmas choice.
// Reasoned: the frost holding through January; the debt as a tally of the Whitsun fleeces.
// Story: the rest. Alice "wants to go to Fillongley now" (Story Bible, Act 2).
export function candlemasInterlude(household) {
  const choice = household.flags.christmasChoice
  const away = household.flags.children === 'fillongley'
  const twelfth = {
    send: 'Hugh drives the children out to Fillongley over the frozen ruts. The house is quiet again.',
    keep: 'The children sing at the Twelfth Night fire. Nobody speaks of London.',
    fetch: 'The children are home. Edith says Thomas has grown an inch since Michaelmas.',
    leave: 'Alice clears the children\u2019s places from the table at last.',
  }[choice] ?? (away ? 'The children are at Fillongley.' : 'The children sing at the Twelfth Night fire.')
  return {
    heading: 'Candlemas',
    rain: false, // the frost holds
    entries: [
      { feast: 'Twelfth Night', date: '5 January 1349', text: twelfth },
      {
        feast: 'St Hilary',
        date: '13 January',
        text: 'The frost holds. The mill-race on the Sherbourne freezes, and the carts bring firewood in at every bar.',
      },
      {
        feast: 'St Vincent',
        date: '22 January',
        text: 'Walter goes over his tallies. Henry Bonde of Lichfield owes him twenty marks for the Whitsun fleeces, due at Michaelmas.',
      },
      {
        feast: 'The Conversion of St Paul',
        date: '25 January',
        text: away
          ? 'Alice asks to go to Fillongley herself, to be with the children. Walter says: when I am back from Lichfield.'
          : 'Alice asks again: all of them to Fillongley, now, while the roads are hard. Walter says: when I am back from Lichfield.',
      },
      {
        feast: 'The Eve of Candlemas',
        date: '1 February',
        text: 'Walter and Hugh ride north before first light.',
        mark: true,
      },
    ],
  }
}

// Candlemas to Lady Day, 1349: the ride home from Lichfield, Lent, and the first deaths.
// Fact: Ash Wednesday fell on 25 February 1349 and Mid-Lent Sunday on 22 March (Easter was
// 12 April); "Remember, man, that thou art dust" at the giving of ashes; no meat in Lent.
// The pestilence breaking out in Coventry in March (Gooder), Spon Street worst. Story: the
// fuller's boy, his family, and Nicholas le Deyster.
export function lentInterlude(household) {
  const taken = household.flags.debt === 'taken'
  const heardWells = household.heard.has('bathWells')
  return {
    heading: 'Lent',
    entries: [
      {
        feast: 'St Blaise',
        date: '3 February 1349',
        text:
          (taken
            ? 'Home from Lichfield with twelve marks sewn into Hugh\u2019s jerkin. Alice counts them twice.'
            : 'Home from Lichfield with Henry\u2019s sealed bond and nothing in the purse. Alice locks the bond in the chest with the deeds.') +
          (heardWells ? ' Walter tells nobody what the clerk from Wells said.' : ''),
      },
      {
        feast: 'Ash Wednesday',
        date: '25 February',
        text: 'Ashes at St Michael\u2019s. Remember, man, that thou art dust. Lent begins: no meat, no weddings, fish on every table.',
      },
      {
        feast: 'St Gregory',
        date: '12 March',
        text: 'The thaw comes, and the rain with it. In Spon Street a fuller\u2019s boy falls sick, with a swelling under his arm. In three days he is dead.',
      },
      {
        feast: 'Mid-Lent Sunday',
        date: '22 March',
        text: 'His mother, then his sister. Then Nicholas le Deyster, who dyed woad beside Roger. The priests go up and down Spon Street with the sacrament.',
      },
      {
        feast: 'Lady Day',
        date: '25 March',
        text: 'The bell at St Michael\u2019s has tolled since first light. Walter goes to see who it is for.',
        mark: true,
      },
    ],
  }
}

// Lady Day to St Mark's Day, 1349: the worst weeks begin.
// Fact: Palm Sunday 5 April and Easter Day 12 April 1349; yew and willow carried for palms in
// England; deeds at St Mary's Hall, witnessed by the mayor, and households making over their
// property to the gilds (after Agnes Bower, who kept a room for her bed). Story: the rest.
export function eastertideInterlude(household) {
  const maudWent = household.flags.maud === 'spon'
  const away = household.flags.children === 'fillongley'
  return {
    heading: 'Eastertide',
    entries: [
      {
        feast: 'Palm Sunday',
        date: '5 April 1349',
        text: maudWent
          ? 'Maud\u2019s mother dies in the night. Maud stays to bury her, and to see to Robin.'
          : 'Word comes that Maud\u2019s mother is dead. Maud was not there to close her eyes.',
      },
      {
        feast: 'Easter Day',
        date: '12 April',
        text: maudWent
          ? 'Maud comes back to Little Park Street, thinner, and says nothing about it. St Michael\u2019s is half empty for Easter.'
          : 'St Michael\u2019s is half empty for Easter. The sexton has stopped counting.',
      },
      {
        feast: 'St George',
        date: '23 April',
        text: 'At St Mary\u2019s Hall the mayor witnesses deed after deed. Agnes atte Well, three doors up, gives her house to the gild of St John and keeps a room for her bed.',
      },
      {
        feast: 'St Mark\u2019s Eve',
        date: '24 April',
        text: away
          ? 'A letter from Fillongley: the children are well. In Coventry the bells do not stop.'
          : 'Alice keeps the children in the house. In Coventry the bells do not stop.',
      },
      {
        feast: 'St Mark',
        date: '25 April',
        text: 'Before dawn, someone in the house is groaning.',
        mark: true,
      },
    ],
  }
}

// St Vitalis to St Pancras, 1349: the height of it. The first of the per-person rolls is made
// here, and whatever it brings is written into the calendar. Fact: Coventry's deeds peak in
// May; on 7 May 1349 a man of the town borrowed £30 from a Coventry mercer, repayable at
// Michaelmas (Gooder; not named here); Corley is two miles from Fillongley. Reasoned: sickness
// in Arden by May. Story: the rest.
export function mayInterlude(household, rng) {
  const f = household.flags
  const he = (id) => (IS_MALE[id] ? 'he' : 'she')
  const him = (id) => (IS_MALE[id] ? 'him' : 'her')
  const cap = (w) => w[0].toUpperCase() + w.slice(1)
  const entries = []

  // after the sickness in April
  const april = f.sick
  if (april) {
    const n = NAMES[april]
    entries.push({
      feast: 'St Peter Martyr',
      date: '29 April 1349',
      text: household.members[april].alive
        ? `${n} is up by the end of the week, as weak as a kitten. The bedding is burnt in the yard.`
        : `The bedding ${n} died in is burnt in the yard. The house is scrubbed from end to end.`,
    })
  }
  entries.push({
    feast: 'May Day',
    date: '1 May',
    text: 'Nobody goes out at dawn to bring in the may. The bells for the dead begin before Prime.',
  })
  const atJohns = Object.keys(household.members).filter(
    (id) => household.members[id].alive && placeOf(household, id) === 'fillongley',
  )
  entries.push({
    feast: 'Holy Cross',
    date: '3 May',
    text: atJohns.length
      ? 'A letter from John at Fillongley. There is sickness at Corley, two miles off. He has them sleep in the barn, away from his own.'
      : 'Word from Fillongley: there is sickness at Corley, two miles off. John has shut his gate.',
  })

  // the roll: everyone, wherever they are
  const events = rollPeriod(household, rng, { coventry: 0.1, fillongley: 0.05 })
  entries.push(...sicknessEntries(household, events, ['5 May', '8 May', '10 May', '11 May'], 'The height of it'))
  household.flags.mayRoll = events

  entries.push({
    feast: '',
    date: '7 May',
    text: 'At the height of it, a man of the town borrows thirty pounds from a mercer, to repay at Michaelmas. Trade goes on.',
  })
  entries.sort((a, b) => parseInt(a.date) - parseInt(b.date) || 0)
  // keep April's entry first (its date is in April)
  entries.sort((a, b) => (a.date.includes('April') ? -1 : b.date.includes('April') ? 1 : 0))

  const head = headOfHousehold(household)
  if (head) {
    const from = placeOf(household, head) === 'fillongley' ? ` rides in from Fillongley and` : ''
    entries.push({
      feast: 'St Pancras',
      date: '12 May',
      text: `The gild master sends for ${NAMES[head]}. ${cap(he(head))}${from} goes to St Mary\u2019s Hall.`,
      mark: true,
    })
  } else {
    entries.push({
      feast: 'St Pancras',
      date: '12 May',
      text: 'The house in Little Park Street stands empty. In the gild\u2019s register, the clerk draws a line through each of their names.',
      mark: true,
    })
  }
  return { heading: 'May', entries, rain: false }
}

// What a period's roll brought, as calendar entries. The dead are buried where they fell:
// the north churchyard of St Michael's, or Fillongley church.
export function sicknessEntries(household, events, days, firstFeast) {
  const he = (id) => (IS_MALE[id] ? 'he' : 'she')
  const him = (id) => (IS_MALE[id] ? 'him' : 'her')
  const cap = (w) => w[0].toUpperCase() + w.slice(1)
  const out = []
  // every roll is resolved, in order, whether or not there is room to tell it in full
  const told = []
  events.forEach((e, k) => {
    const n = NAMES[e.id]
    const away = e.where === 'fillongley'
    const date = days[Math.min(k, days.length - 1)]
    let text
    if (e.lives) {
      markRecovered(household, e.id)
      text = away
        ? `At Fillongley, ${n} falls sick. John puts ${him(e.id)} in the byre, away from his own children. On the fourth day the swelling breaks, and ${he(e.id)} lives.`
        : `${n} falls sick in the house. On the fourth day the swelling breaks, and ${he(e.id)} lives.`
    } else {
      markDead(household, e.id, date + ' 1349')
      household.members[e.id].buriedAt = e.where
      const fast = e.lungs ? 'and in two days' : 'and on the third day'
      text = away
        ? `At Fillongley, ${n} falls sick, ${fast} ${he(e.id)} is dead. John buries ${him(e.id)} at Fillongley church.`
        : `${n} falls sick in the house, ${fast} ${he(e.id)} is dead. ${cap(he(e.id))} goes into the north churchyard under the gild\u2019s pall.`
    }
    told.push({ e, text, date })
  })
  // who leads the house now, said once, after everything this period has taken
  const deaths = events.filter((e) => !e.lives).map((e) => e.id)
  const head = headOfHousehold(household)
  let after = ''
  if (deaths.includes('walter') && household.members.alice.alive) after = ' Alice is a widow.'
  else if (head && deaths.some((id) => ['walter', 'alice', 'joan', 'hugh'].includes(id)) && head !== 'walter' && head !== 'alice')
    after = ` ${NAMES[head]} is the head of what is left of the household.`

  told.slice(0, 3).forEach((t, k) => {
    out.push({ feast: k === 0 ? firstFeast : '', date: t.date, text: t.text + (k === Math.min(2, told.length - 1) ? after : ''), sick: true })
  })
  if (told.length > 3) {
    const rest = told.slice(3).map(({ e }) => `${NAMES[e.id]}, who ${e.lives ? 'lives' : 'dies'}`)
    out.push({ feast: '', date: days[days.length - 1], text: `And ${rest.join(', and ')}. There is no time to write it all down.` + after, sick: true })
    // the "after" line belongs to the last entry when there are more than three
    out[2].text = out[2].text.replace(after, '')
  }
  const anyAlive = Object.values(household.members).some((m) => m.alive)
  if (!events.length && anyAlive)
    out.push({ feast: firstFeast, date: days[0], text: 'Nobody in the household falls sick. Nobody dares to say so aloud.' })
  return out
}

// Whitsun to St Laurence, 1349: the Empty Summer. The second per-person roll, with the town
// quieter now and Arden worse. Fact: the Ordinance of Labourers, 18 June 1349 (reapers 2d a
// day in the first week of August, 3d in the second, no food); the Prior, William Irreys, died
// on 29 July 1349; Lammas, the loaf-mass of the first corn; Knighton's prices that year, a horse
// for half a mark and a stone of wool for 9d. Reasoned: the ordinance cried at the Cross.
// Story: Henry Bonde's fate (chance) and the rest.
export function summerInterlude(household, rng) {
  const f = household.flags
  const head0 = headOfHousehold(household)
  const heir = ['thomas', 'joan', 'margery'].find((id) => household.members[id].alive)
  const entries = []
  entries.push({
    feast: 'Whitsun',
    date: '31 May 1349',
    text:
      f.gild === 'given'
        ? 'The gild\u2019s rent-roll has a new line: a rose at Midsummer, for the house in Little Park Street.'
        : heir
          ? `The house in Little Park Street is still whole, and still to be ${NAMES[heir]}\u2019s.`
          : 'The house in Little Park Street is still whole. There is nobody now to leave it to.',
  })
  entries.push({
    feast: '',
    date: '18 June',
    text: 'The crier reads the king\u2019s new ordinance at the Cross: no labourer to take more than he took before the pestilence.',
  })
  entries.push({
    feast: 'Midsummer',
    date: '24 June',
    text: 'A year since Walter rode out to Fillongley with Thomas, in the rain.',
    optional: true,
  })

  // the summer roll: the town quieter now, Arden worse
  const events = rollPeriod(household, rng, { coventry: 0.04, fillongley: 0.09 })
  entries.push(...sicknessEntries(household, events, ['2 July', '9 July', '16 July', '20 July'], 'St Swithun\u2019s weeks'))
  f.summerRoll = events

  entries.push({
    feast: '',
    date: '29 July',
    text: 'The Prior, William Irreys, dies. The bells of Holy Trinity toll for the town\u2019s great lord.',
  })
  entries.push({
    feast: 'Lammas',
    date: '1 August',
    text: 'No loaves of new corn this Lammas: in Arden it still stands, with nobody to cut it. A horse sells for half a mark.',
  })

  // Henry Bonde, and the Lichfield money: chance, like everything else
  const henryDead = rng.next() < 0.4
  f.henry = henryDead ? 'dead' : 'alive'
  entries.push({
    feast: '',
    date: '4 August',
    text:
      f.debt === 'waited'
        ? henryDead
          ? 'Word from Lichfield: Henry Bonde is dead. His widow writes that there is no money, only fleeces rotting in the barn.'
          : 'Henry Bonde writes from Lichfield: he lives, and he will pay the twenty marks at Michaelmas, if he can.'
        : henryDead
          ? 'Word from Lichfield: Henry Bonde is dead. The twelve marks are safe in the chest.'
          : 'Henry Bonde writes from Lichfield. He lives. The twelve marks are long spent.',
  })

  const head = headOfHousehold(household)
  if (head) {
    const there = placeOf(household, head) === 'fillongley'
    entries.push({
      feast: 'St Laurence',
      date: '10 August',
      text: there
        ? `At Fillongley the wheat is ripe. John and ${NAMES[head]} go out to look at it.`
        : `${NAMES[head]} rides out to Fillongley, to see who is left, and to see to John\u2019s harvest.`,
      mark: true,
    })
  } else {
    entries.push({
      feast: 'St Laurence',
      date: '10 August',
      text: 'The house in Little Park Street stands empty. In the gild\u2019s register, the clerk draws a line through each of their names.',
      mark: true,
    })
  }
  // a long page drops Midsummer first
  const page = entries.length > 7 ? entries.filter((e) => !e.optional) : entries
  return { heading: 'High Summer', entries: page, rain: false, headChanged: head !== head0 }
}

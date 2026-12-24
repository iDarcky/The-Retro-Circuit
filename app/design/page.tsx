'use client';

import { useState } from 'react';
import Bit from '../../components/brand/Bit';
import { PixelMark } from '../../components/console-v2/PixelIcon';
import { KINDS, type Kind } from '../../components/console-v2/kind';
import { Choice, Dropdown, TextField } from '../../components/look/controls';
import { Band, Look, Note, Section, type Tone } from '../../components/look/Look';
import Mascots from '../../components/look/Mascots';
import PixelScene from '../../components/look/PixelScene';
import Questions from '../../components/look/Questions';
import { button, h1, h2, h3, inlineLink } from '../../components/look/styles';

/* The living reference of the public site's look (components/look). Everything here is drawn with
 * the real pieces, so it always shows what the site uses. The rules in words are in CLAUDE.md. */

const TONES: { tone: Tone; name: string; pages: string }[] = [
    { tone: 'violet', name: 'Lavender', pages: 'Home, Finder, credits, errors' },
    { tone: 'cyan', name: 'Cyan', pages: 'Consoles' },
    { tone: 'yellow', name: 'Yellow', pages: 'Best of' },
    { tone: 'mint', name: 'Mint', pages: 'Fabricators' },
    { tone: 'peach', name: 'Peach', pages: 'News, about' },
    { tone: 'rose', name: 'Rose', pages: 'Terms' },
    { tone: 'blue', name: 'Blue', pages: 'Privacy' },
];
const KIND_KEYS = Object.keys(KINDS) as Kind[];

const SURFACES = [
    ['surface-page', 'The page', 'bg-surface-page'],
    ['surface-card', 'Cards and boxes', 'bg-surface-card'],
    ['surface-raised', 'Hover, highlighted rows', 'bg-surface-raised'],
    ['line', 'Every border', 'bg-line'],
    ['fg', 'Text', 'bg-fg'],
    ['fg-secondary', 'Quieter text and labels', 'bg-fg-secondary'],
    ['link', 'Links and small marks, follows the band', 'bg-link'],
    ['buy', 'Main buttons, violet on every page', 'bg-buy'],
    ['status-success', 'Better, good, done', 'bg-status-success'],
    ['status-warning', 'Watch out', 'bg-status-warning'],
    ['status-error', 'Errors', 'bg-status-error'],
];

const NEVER = [
    'Round corners, shadows, glows or glass. Everything is square and flat.',
    'Text under 16px, or forced capitals.',
    'Pixel letters for reading. They stay on the homepage title, the VS badge and small numbers.',
    'A mirrored mascot. Only the eyes change side.',
    'Rows of label, bold word and sentence. People do not read them.',
    'Raw colour codes in components. Use the names on this page.',
];

export default function DesignSystemPage() {
    const [tone, setTone] = useState<Tone>('violet');
    const [picked, setPicked] = useState<string[]>(['Android']);
    const [sort, setSort] = useState('new');

    return (
        <Look page="home" tone={tone} className="pb-10 lg:pb-16">
            <Band
                title="Design system"
                lead="The colours, type and pieces every public page uses, drawn with the real code. Pick a colour below to see the whole page wear it."
                art={<Mascots kinds={KIND_KEYS} />}
            />

            <Section id="bands" title="Page colours">
                <div className="grid grid-cols-2 md:grid-cols-4 gap-2">
                    {TONES.map((t) => (
                        <button key={t.tone} type="button" data-tone={t.tone} aria-pressed={tone === t.tone} onClick={() => setTone(t.tone)}
                            className={`text-left min-h-[120px] p-4 flex flex-col justify-end bg-band text-band-ink border-4 ${tone === t.tone ? 'border-fg' : 'border-transparent'}`}>
                            <span className="text-[20px] font-extrabold leading-[1.2]">{t.name}</span>
                            <span className="text-[16px] leading-[1.35]">{t.pages}</span>
                        </button>
                    ))}
                    <div className="min-h-[120px] p-4 flex flex-col justify-end text-[#17131f] bg-[linear-gradient(105deg,var(--p1)_50%,var(--p2)_50%)]">
                        <span className="text-[20px] font-extrabold leading-[1.2]">Blue and red</span>
                        <span className="text-[16px] leading-[1.35]">VS Mode</span>
                    </div>
                </div>
                <Note>One colour on top of each page. Below it the page is dark, and only links and small marks pick the colour up.</Note>
            </Section>

            <Section id="kinds" title="Handheld kinds">
                <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-2">
                    {KIND_KEYS.map((k) => (
                        <div key={k} data-kind={k} className="p-4 bg-band text-band-ink">
                            <p className="text-[20px] font-extrabold leading-[1.2]">{KINDS[k].label}</p>
                            <p className="text-[16px] leading-[1.35]">{KINDS[k].line}</p>
                        </div>
                    ))}
                </div>
                <Note>The top of a console page and every photo tile wear the colour of the handheld&apos;s kind.</Note>
            </Section>

            <Section id="surfaces" title="Other colours">
                <ul className="grid sm:grid-cols-2 border-t border-l border-line">
                    {SURFACES.map(([name, job, cls]) => (
                        <li key={name} className="flex items-center gap-4 p-3 border-r border-b border-line">
                            <span className={`w-14 h-14 shrink-0 border border-line ${cls}`} />
                            <span className="leading-[1.35]"><span className="block font-bold">{name}</span><span className="block text-[17px] text-fg-secondary">{job}</span></span>
                        </li>
                    ))}
                </ul>
            </Section>

            <Section id="type" title="Type">
                <div className="flex flex-col gap-7">
                    <div><Label>Page title, smaller when it is long</Label><p className={`${h1} text-[44px] lg:text-[62px]`}>Retroid Pocket 6</p></div>
                    <div><Label>Section title</Label><p className={h2}>What it plays</p></div>
                    <div><Label>Box title</Label><p className={h3}>Screen</p></div>
                    <div><Label>Reading text, 18px</Label><p className="max-w-[62ch]">A 5.5 inch OLED screen and a Snapdragon 8 Gen 2 make it one of the strongest Android handhelds. <a href="#type" className={inlineLink}>Links are underlined</a>.</p></div>
                    <div><Label>Quiet text, 17px</Label><p className="text-[17px] text-fg-secondary">Launch prices in US dollars. Shops may charge more.</p></div>
                    <div><Label>Pixel letters, homepage title only</Label><p className="font-pixel text-[24px]">Welcome to the Circuit</p></div>
                </div>
                <Note className="mt-7">The reading font is Atkinson Hyperlegible Next. Nothing on a public page is under 16px.</Note>
            </Section>

            <Section id="pieces" title="Pieces">
                <div className="grid lg:grid-cols-2 gap-x-14 gap-y-10">
                    <div>
                        <h3 className={`${h3} mb-4`}>Buttons</h3>
                        <div className="flex flex-wrap gap-3">
                            <button type="button" className={button.main}>Main button</button>
                            <button type="button" className={button.line}>Quiet button</button>
                        </div>
                        <div className="mt-3 p-5 bg-band flex flex-wrap gap-3">
                            <button type="button" className={button.band}>On the colour</button>
                            <button type="button" className={button.bandLine}>Quiet one</button>
                        </div>
                    </div>
                    <div>
                        <h3 className={`${h3} mb-4`}>Choices</h3>
                        <div className="flex flex-wrap gap-2">
                            {['Android', 'Linux', 'Under $200', 'OLED', 'Clamshell'].map((c) => (
                                <Choice key={c} selected={picked.includes(c)} onClick={() => setPicked((s) => (s.includes(c) ? s.filter((x) => x !== c) : [...s, c]))}>{c}</Choice>
                            ))}
                        </div>
                    </div>
                    <div>
                        <h3 className={`${h3} mb-4`}>Boxes to fill in</h3>
                        <div className="grid sm:grid-cols-2 gap-4">
                            <TextField label="Search" placeholder="Retroid, Anbernic…" />
                            <Dropdown label="Sort by" value={sort} onChange={setSort} options={[{ value: 'new', label: 'Newest' }, { value: 'price', label: 'Price, low to high' }, { value: 'score', label: 'Circuit Score' }]} />
                        </div>
                    </div>
                    <div>
                        <h3 className={`${h3} mb-4`}>Good and bad</h3>
                        <ul className="flex flex-col gap-2">
                            <li className="flex gap-3"><PixelMark name="plus" label="Good:" className="mt-[3px] w-5 h-5 text-status-success" />Sharp OLED screen</li>
                            <li className="flex gap-3"><PixelMark name="minus" label="Not so good:" className="mt-[3px] w-5 h-5 text-status-warning" />Heavy for a pocket</li>
                        </ul>
                    </div>
                    <div>
                        <h3 className={`${h3} mb-4`}>Questions</h3>
                        <Questions items={[{ q: 'Where does the answer go?', a: 'Under the question, one tap away. The text is always in the page.' }, { q: 'And when there are many?', a: 'They stack, with a line between them.' }]} />
                    </div>
                    <div>
                        <h3 className={`${h3} mb-4`}>Drawings</h3>
                        <div className="px-5 pt-5 bg-band flex flex-wrap items-end justify-between gap-6">
                            <Bit size={120} />
                            <PixelScene name="factory" className="lg:[--px:4px]" />
                            <PixelScene name="paper" className="lg:[--px:4px]" />
                        </div>
                    </div>
                </div>
            </Section>

            <Section id="never" title="Never">
                <ul className="flex flex-col gap-2.5 max-w-[70ch]">
                    {NEVER.map((n) => (
                        <li key={n} className="flex gap-3"><PixelMark name="no" label="Never:" className="mt-[3px] w-5 h-5 text-status-error" />{n}</li>
                    ))}
                </ul>
            </Section>
        </Look>
    );
}

const Label = ({ children }: { children: string }) => <p className="text-[16px] text-fg-secondary">{children}</p>;

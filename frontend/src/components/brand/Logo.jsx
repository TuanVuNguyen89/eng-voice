import Mascot from './Mascot';

/** Sao's face and the letter-spaced name, top left of every screen. */
export default function Logo() {
  return (
    <span className="logo">
      <Mascot size={24} decorative />
      <span>Sao</span>
    </span>
  );
}

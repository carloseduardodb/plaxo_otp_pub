/** A cena do ícone do app, em tamanho de tela. */
export default function Sunset() {
  return (
    <div className="sunset" aria-hidden="true">
      <div className="sun" />
      <div className="sea">
        {[0, 1, 2, 3, 4].map((i) => (
          <i key={i} style={{ width: 92 + i * 26, animationDelay: `${i * -0.7}s` }} />
        ))}
      </div>
    </div>
  );
}

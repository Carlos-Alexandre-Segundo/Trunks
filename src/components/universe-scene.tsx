import Image from 'next/image';
import UniverseScroll from './universe-scroll';

const fantasySource = '/assets/trunks-dragon-scene-hd.webp';

export default function UniverseScene() {
  return (
    <>
      <figure className="universe-victory">
        <Image
          src="/assets/fight-victory.webp"
          quality={90}
          sizes="(max-width: 900px) 900px, 100vw"
          alt="João Felipe Trunks com o braço levantado pelo árbitro após uma vitória no MMA"
          loading="lazy"
          width={984}
          height={656}
        />
        <Image
          id="universe-fantasy"
          className="universe-fantasy"
          src={fantasySource}
          quality={90}
          sizes="(max-width: 900px) 900px, 100vw"
          alt="Trunks de Dragon Ball com a espada erguida em um cenário fictício"
          preload
          width={1536}
          height={1024}
        />
      </figure>
      <UniverseScroll />
    </>
  );
}

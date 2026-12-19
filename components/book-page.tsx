import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { availableBookAsset, availableBookResource } from '@/lib/book-assets';
import { book } from '@/lib/publication-profile';
import { BookExperience } from './book-experience';
import { BookLaunchClock } from './book-launch-clock';

export function BookPage() {
  const art = {
    title: book.title, subtitle: book.subtitle, author: book.author, description: book.description,
    front: availableBookAsset(book.cover.front, 'cover'), back: availableBookAsset(book.cover.back, 'cover'),
  };
  return <div className="book-publication">
    <section className="book-cinematic" aria-labelledby="book-title">
      <div className="wrap book-cinematic-grid">
        <div className="book-cinematic-copy">
          <p className="eyebrow">AFPI Research Book</p>
          <h1 id="book-title">{book.title}</h1>
          <p className="book-subtitle">{book.subtitle}</p>
          <p className="book-author">{book.author}</p>
          <p className="book-description">{book.description}</p>
          <BookLaunchClock releaseAt={book.releaseAt} timeZone={book.timeZone} preview={availableBookResource(book.preview)}/>
          <a className="text-link" href="#proposed-chapters">Explore proposed chapters <ArrowRight size={16}/></a>
        </div>
        <BookExperience art={art}/>
      </div>
    </section>
    <div className="wrap book-editorial">
      <section id="proposed-chapters" aria-labelledby="book-contents-title">
        <p className="eyebrow">Proposed chapters</p><h2 id="book-contents-title">Planned contents</h2>
        <ol className="book-chapter-list">{book.chapters.map((chapter, index) => <li key={chapter}><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span><span>{chapter}</span></li>)}</ol>
      </section>
      <div className="book-editorial-links"><Link className="text-link" href="/publications">Read the AFPI research manuscript <ArrowRight size={16}/></Link><Link className="text-link" href="/about#collaboration">Contact the author <ArrowRight size={16}/></Link></div>
    </div>
  </div>;
}


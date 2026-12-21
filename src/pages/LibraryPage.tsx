import {useEffect, useMemo, useRef, useState} from 'react';
import {LibraryBig,ArrowUpDown,Search,X} from 'lucide-react';
import type {Book, Status} from '../model';
import {statusLabel} from '../model';
import BookCover from '../components/BookCover';

/** Split books into explicit rows so each row receives its own wooden shelf. */
function splitIntoRows<T>(items: T[], columns: number): T[][] {
  const result: T[][] = [];
  for (let index = 0; index < items.length; index += columns) {
    result.push(items.slice(index, index + columns));
  }
  return result;
}

export default function LibraryPage({books, onOpen}: {books: Book[]; onOpen: (book: Book) => void}) {
  const [tab, setTab] = useState<'ALL' | Status>('ALL');
  const [sort, setSort] = useState<'recent'|'oldest'|'rating'|'title'>('recent');
  const [searchQuery, setSearchQuery] = useState('');
  const keyword = searchQuery.trim().toLocaleLowerCase();
  const filtered = useMemo(() => books.filter(book => {
    if (tab !== 'ALL' && book.status !== tab) return false;
    if (!keyword) return true;
    return book.title.toLocaleLowerCase().includes(keyword) ||
      book.authors.some(author => author.toLocaleLowerCase().includes(keyword));
  }).sort((a,b)=>{
    if(sort==='rating')return (Number(b.ratingValue??b.rating)||0)-(Number(a.ratingValue??a.rating)||0)||b.createdAt.localeCompare(a.createdAt);
    if(sort==='title')return a.title.localeCompare(b.title,'ko');
    if(sort==='oldest')return a.createdAt.localeCompare(b.createdAt);
    return b.createdAt.localeCompare(a.createdAt);
  }), [books, tab, sort, keyword]);
  const shelfRef = useRef<HTMLDivElement>(null);
  const [columns, setColumns] = useState(4);

  useEffect(() => {
    const element = shelfRef.current;
    if (!element) return;

    // Observe the shelf container, not the viewport: collapsing the side menu
    // or resizing the browser will also reflow books and their individual planks.
    const update = (width: number) => {
      const itemWidth = width <= 600 ? 92 : 128;
      const usableWidth = Math.max(0, width - 24);
      setColumns(Math.max(1, Math.min(8, Math.floor(usableWidth / itemWidth))));
    };
    update(element.clientWidth);
    const observer = new ResizeObserver(entries => {
      for (const entry of entries) update(entry.contentRect.width);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [filtered.length > 0]);

  const rows = useMemo(() => splitIntoRows(filtered, columns), [filtered, columns]);

  return <>
    <div className="page-heading">
      <p className="eyebrow">MY BOOKSHELF</p>
      <h1>나의 서재</h1>
      <p>책장에 한 권씩 채워가는 나만의 독서 컬렉션 <span className="description-separator">·</span> 책 표지를 눌러 상태와 기록을 수정하세요.</p>
    </div>
    <div className="library-search-row">
      <label className="library-search" htmlFor="library-search-input">
        <Search size={19} aria-hidden="true"/>
        <input id="library-search-input" type="search" autoComplete="off"
          value={searchQuery} onChange={event => setSearchQuery(event.target.value)}
          placeholder="내 서재에서 책 제목 또는 저자 검색" aria-label="내 서재에서 책 제목 또는 저자 검색"/>
      </label>
      {searchQuery && <button type="button" className="library-search-clear" onClick={() => setSearchQuery('')}>
        <X size={15}/> 검색어 지우기
      </button>}
    </div>
    <div className="library-controls"><div className="tabs">
      {(['ALL', 'WISH', 'READING', 'DONE'] as const).map(status =>
        <button key={status} className={tab === status ? 'active' : ''} onClick={() => setTab(status)}>
          {status === 'ALL' ? '전체' : statusLabel[status]}
          <span>{status === 'ALL' ? books.length : books.filter(book => book.status === status).length}</span>
        </button>
      )}
    </div>
    <label className="library-sort"><ArrowUpDown size={15}/> 정렬 <select aria-label="서재 정렬" value={sort} onChange={e=>setSort(e.target.value as typeof sort)}><option value="recent">최근 추가순</option><option value="oldest">오래된순</option><option value="rating">별점 높은순</option><option value="title">제목 가나다순</option></select></label></div>
    {keyword && <div className="library-search-count" role="status" aria-live="polite">
      <strong>검색 결과 {filtered.length}권</strong>
      <span>{tab === 'ALL' ? '전체 서재' : statusLabel[tab]}에서 제목·저자로 검색했어요.</span>
    </div>}
    {filtered.length ?
      <div className="bookshelf" ref={shelfRef} aria-label="나의 책장">
        <div className="bookshelf-rows">
          {rows.map((row, rowIndex) =>
            <div className="bookshelf-row-block" key={`${tab}-${rowIndex}`}>
              <div className="shelf-books" role="group" aria-label={`${rowIndex + 1}번째 책장 줄`}>
                {row.map(book =>
                  <button
                    type="button"
                    className={`shelf-book shelf-${book.status.toLowerCase()}`}
                    key={book.id}
                    onClick={() => onOpen(book)}
                    title={`${book.title} · 클릭해서 독서 기록 편집`}
                  >
                    <BookCover src={book.thumbnail} title={book.title}/>
                  </button>
                )}
              </div>
              <div className="shelf-board" aria-hidden="true"/>
            </div>
          )}
        </div>

      </div>
      : <div className="empty" role="status">
          {keyword ? <>
            <Search size={30}/><h3>검색 결과가 없어요</h3>
            <p>다른 책 제목이나 저자를 입력하거나 독서 상태를 바꿔보세요.</p>
            <button type="button" className="btn-secondary" onClick={() => {setSearchQuery('');setTab('ALL');}}>검색·필터 초기화</button>
          </> : <>
            <LibraryBig size={30}/><h3>아직 이 책장에 책이 없어요</h3>
            <p>도서 검색에서 관심 있는 책을 담아보세요.</p>
          </>}
        </div>}
  </>;
}

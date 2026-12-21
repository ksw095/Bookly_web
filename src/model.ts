export type Status='WISH'|'READING'|'DONE';
export type Book={id:string;title:string;authors:string[];publisher:string;isbn:string;datetime:string;thumbnail:string;status:Status;rating:number;ratingValue:number|null;memo:string;shortReview:string|null;quote:string|null;progress:number|null;createdAt:string;readingStartedAt:string|null;readingFinishedAt:string|null};
export type KakaoBook={title:string;authors:string[];publisher:string;isbn:string;datetime:string;thumbnail:string;contents:string;url:string;price?:number;sale_price?:number;translators?:string[];status?:string};
export type User={id:string;email:string};
export const statusLabel:Record<Status,string>={WISH:'위시리스트',READING:'독서 중',DONE:'완독'};

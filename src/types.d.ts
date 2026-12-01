export interface Word {
  en: string;
  accept?: string[];
}

export interface PictureWord extends Word {
  image: string;
}

export interface Topic {
  id: string;
  namePl: string;
  icon: string;
  words: PictureWord[];
}

export type ScreenName = 'start' | 'menu' | 'lesson' | 'end';

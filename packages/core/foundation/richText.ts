export type RichTextRun={text:string;fontSize?:number;bold?:boolean;italic?:boolean;underline?:boolean;color?:string;link?:string};
export type RichTextDocument={paragraphs:Array<{runs:RichTextRun[]}>};
export type Announcement={loginOnly?:boolean;id:string;title:string;enabled:boolean;mode:'once'|'always';content:RichTextDocument};

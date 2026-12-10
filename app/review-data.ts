export type Review={id:string;name:string;rating:number;text:string;detail:string;status:'pending'|'published';createdAt:string};
export const previewReviews:Review[]=[
  ['A comfortable new favourite','The sofa makes our living room feel so welcoming. We love having a comfortable place to relax together.'],
  ['The right fit for our home','The dining table fits our space beautifully. It has become the centre of our everyday meals.'],
  ['Thoughtful details','We enjoyed choosing a finish that works with our room. The little details bring everything together.'],
  ['A calmer bedroom','Our new bedroom furniture gives the space a lovely, settled feeling. We are enjoying the change.'],
  ['Space for everyday living','The storage unit keeps our room organised and gives our favourite pieces a place to shine.'],
  ['A welcoming corner','A comfortable chair and a side table were just what our reading corner needed.']
].map(([detail,text],i)=>({id:'preview-'+i,name:'Sample customer '+(i+1),rating:5,text,detail,status:'published',createdAt:''}));

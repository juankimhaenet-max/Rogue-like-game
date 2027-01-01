// Only a public UTC timestamp. No cookies, identity, progression or credentials.
export default function time(request,response){
 response.setHeader('Cache-Control','no-store, max-age=0')
 if(request.method!=='GET')return response.status(405).end()
 return response.status(200).json({now:Date.now()})
}

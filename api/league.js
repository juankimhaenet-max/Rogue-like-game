import {competition} from '../server/competition.mjs'

const secret=process.env.NEONRUSH_LEAGUE_KEY
const handle=competition({
 secret,origin:'https://firestore.googleapis.com',project:'neon-rush-f96be'
})

export default async function league(req,res){
 res.setHeader('Cache-Control','no-store, private')
 res.setHeader('X-Content-Type-Options','nosniff')
 if(req.method==='GET'){
  const ready=!!secret&&secret.length>=40
  return res.status(ready?200:503).json({ready,league:'weekly-v1'})
 }
 if(req.method!=='POST')return res.status(405).json({error:'method'})
 if(!req.headers['content-type']?.startsWith('application/json')||
    !req.body||typeof req.body!=='object'||JSON.stringify(req.body).length>7200)
  return res.status(400).json({error:'request'})
 const {status,...reply}=await handle(req.body,req.headers.authorization)
 return res.status(status).json(reply)
}

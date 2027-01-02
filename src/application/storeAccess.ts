import catalog from '../data/betaShop.json'
import {mockEnabled} from '../infrastructure/gameTime'

// The public beta grants only explicitly listed, zero-won offers. Turning it
// off restores the offline shop. It never enables an ad network or payments.
export const publicBeta=catalog.publicBeta
export const shopOpen=()=>publicBeta||mockEnabled()

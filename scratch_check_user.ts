import 'dotenv/config'
import { supabaseAdmin } from './lib/supabase/admin'

async function checkUser() {
  const email = 'patelaysuh7869595243@gmail.com'
  
  console.log('--- Checking Users table ---')
  const { data: user, error: userError } = await supabaseAdmin
    .from('users')
    .select('*')
    .ilike('email', email)
    .maybeSingle()
  
  if (userError) console.error('User Error:', userError)
  else console.log('User Record:', user)

  console.log('\n--- Checking Invites table ---')
  const { data: invite, error: inviteError } = await supabaseAdmin
    .from('invites')
    .select('*')
    .ilike('email', email)
    .maybeSingle()
    
  if (inviteError) console.error('Invite Error:', inviteError)
  else console.log('Invite Record:', invite)

  console.log('\n--- Checking Profiles table ---')
  const { data: profile, error: profileError } = await supabaseAdmin
    .from('profiles')
    .select('*')
    .ilike('email', email)
    .maybeSingle()
    
  if (profileError) console.error('Profile Error:', profileError)
  else console.log('Profile Record:', profile)
}

checkUser()

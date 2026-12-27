# The second pass

The first complete version is a draft. What separates a quick demo from work people pay for is a few rounds of looking hard and fixing one thing at a time.

## The loop

1. **Take screenshots** of each moment, desktop and phone: `node shoot.mjs http://localhost:3000 sheet.jpg "0,0.25,0.5,0.75,1"`.
2. **Hold them next to photos of the real thing.** Zoom into three places at 200%. Compare light, colour, size and edges with the details you noted at the start.
3. **Name the one thing that looks most fake.** Fix that, take the picture again and look again. One thing at a time shows you what helped.
4. **After about three failed tries, build it another way.** Delete it and change the method: a photo instead of a model, a texture instead of geometry, a different angle, or leave it out. More tweaking rarely saves a wrong approach.
5. **Keep the better version.** If the old one wins somewhere, bring that part back.

Notes are easiest to act on in three lists: **push** (make it stronger), **kill** (take it out), **leave alone** (already works).

## Look at movement, not only stills

Take a run of frames close together, such as `"0.40,0.41,0.42,0.43,0.44"`, and go through them one by one. Watch for:

- flicker, shimmering lines and surfaces fighting for the same place
- things that jump, pop in, slide on the ground or pass through each other
- weight that feels wrong: heavy things that start and stop at once
- the far background. Small mistakes there are what people notice without knowing why

## Small things that make a place feel alive

Choose a few that belong to the scene: something moves in the wind, wet things shine, a light is on in a window, steam rises, dust drifts through a beam, a sign swings a little, the subject reacts to the pointer. Sound can be lovely too, if it starts only when the visitor turns it on. Keep all of this still under reduced motion.

## A fresh pair of eyes

You stop seeing your own mistakes. If you can start a subagent and the user is fine with that, give it only the screenshots and one sentence about the business, and ask what a picky designer, or a demanding customer, would dislike. If you can't, take a break from the code and answer that question yourself from the screenshots alone. Fix the list, then go through everything once more.

## Scoring

Give it a mark out of 10 for first glance, one memorable moment, type, space, colour, movement, phone and words. Work on the two lowest. Stop when a round no longer changes much.

## At the end

Tell the user honestly what still looks weakest and what you couldn't test. They will find it anyway, and it is the best list for next time.

## Prompts worth keeping

For a user who wants to push the result further, or for your own notes:

- "Make this a site a business would pay for. Take your time, you are the director."
- "Before any code, look at photos of the real thing: light, colours, sizes, how it moves."
- "Give me a rough version I can scroll from start to finish first."
- "Zoom in, find the one thing that looks most fake, fix it, and look again."
- "If it is still ugly after three tries, delete it and build it another way."
- "Go through the frames one by one and catch anything that flickers or moves strangely."
- "Show the screenshots to a fresh critic and fix what they dislike."
- "Tell me honestly what still looks weak and what you couldn't test."

Part of this method was inspired by prompts shared by [@cryptowluha](https://x.com/cryptowluha/status/2136819360966574233).

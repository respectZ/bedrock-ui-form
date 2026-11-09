<script lang="ts">
	import { AppBar, Menu, Portal, Tabs } from '@skeletonlabs/skeleton-svelte';
	import Bedrock from '../components/bedrock';
	import { Layers, Images, Plus, Form, Settings2, Info, X, PenLine } from '@lucide/svelte';
</script>

<div class="flex h-screen w-screen flex-col overflow-hidden">
	<AppBar>
		<AppBar.Toolbar class="flex items-center justify-start">
			<AppBar.Headline class="text-xl font-bold">bedrock-ui-form</AppBar.Headline>
			<Menu>
				<Menu.Trigger class="btn w-fit">File</Menu.Trigger>
				<Portal>
					<Menu.Positioner>
						<Menu.Content>
							<Menu.Item value="new">New</Menu.Item>
							<Menu.Item value="open">Open</Menu.Item>
							<Menu.Separator />
							<Menu.Item value="Export">Export as .mcaddon</Menu.Item>
						</Menu.Content>
					</Menu.Positioner>
				</Portal>
			</Menu>
			<button type="button" class="btn">Project</button>
		</AppBar.Toolbar>
	</AppBar>
	<div class="flex flex-1 gap-x-4 overflow-y-auto p-4">
		<div class="flex w-80 flex-none flex-col gap-y-4">
			<div
				class="flex flex-1 flex-col gap-y-4 overflow-y-auto card preset-filled-surface-100-900 p-4"
			>
				<div class="flex items-center gap-x-2">
					<Layers />
					<span class="flex-1">Pages <span class="badge preset-filled-brand text-xs">3</span></span>
					<button type="button" class="btn preset-filled-brand">
						<Plus />
					</button>
				</div>
				<hr class="hr" />
				<div class="flex flex-col gap-y-4">
					<button type="button" class="flex gap-x-2 rounded-md preset-filled-brand p-2">
						<Form />
						<span class="flex-1 truncate text-left">ActionForm 1</span>
					</button>
					<button type="button" class="flex gap-x-2 rounded-md p-2 hover:preset-tonal">
						<Settings2 />
						<span class="flex-1 truncate text-left">ModalForm 2</span>
					</button>
					<button type="button" class="flex gap-x-2 rounded-md p-2 hover:preset-tonal">
						<Info />
						<span class="flex-1 truncate text-left">MessageForm 3</span>
					</button>
				</div>
			</div>
			<div
				class="flex flex-1 flex-col gap-y-4 overflow-y-auto card preset-filled-surface-100-900 p-4"
			>
				<div class="flex items-center gap-x-2">
					<Images />
					<span class="flex-1"
						>Textures <span class="badge preset-filled-brand text-xs">2</span></span
					>
					<button type="button" class="btn preset-filled-brand">
						<Plus />
					</button>
				</div>
				<hr class="hr" />
				<div class="flex flex-col gap-y-4">
					<div class="flex items-center gap-x-2 p-2">
						<div
							style:background-image={`url("textures/amethyst_shard.png")`}
							style:image-rendering="pixelated"
							class="h-6 w-6 bg-contain bg-center bg-no-repeat"
						></div>
						<div class="flex flex-1 flex-col truncate text-left">
							<span class="truncate">Amethyst Shard</span>
							<span class="truncate text-xs opacity-50">textures/items/amethyst_shard.png</span>
						</div>
						<button type="button">
							<PenLine class="size-4 opacity-50 hover:cursor-pointer hover:opacity-100" />
						</button>
						<button type="button">
							<X class="size-4 opacity-50 hover:cursor-pointer hover:opacity-100" />
						</button>
					</div>
					<div class="flex items-center gap-x-2 p-2">
						<div
							style:background-image={`url("textures/amethyst_shard.png")`}
							style:image-rendering="pixelated"
							class="h-6 w-6 bg-contain bg-center bg-no-repeat"
						></div>
						<div class="flex flex-1 flex-col truncate text-left">
							<span class="truncate">Custom Shard aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa</span>
							<span class="w-auto truncate text-xs opacity-50"
								>textures/aaaaaaaaaaaaaaaaaa/amethyst_shard.png</span
							>
						</div>
						<button type="button">
							<PenLine class="size-4 opacity-50 hover:cursor-pointer hover:opacity-100" />
						</button>
						<button type="button">
							<X class="size-4 opacity-50 hover:cursor-pointer hover:opacity-100" />
						</button>
					</div>
				</div>
			</div>
		</div>

		<div
			class="grid-bg flex w-64 flex-1 flex-col items-center justify-center overflow-y-auto preset-outlined-brand p-4"
		>
			<Bedrock.LongForm
				title="Lorem ipsum, dolor sit amet consectetur adipisicing elit. In officia libero facere accusamus eius placeat quo aut minima doloremque, corporis, illo culpa! Explicabo reprehenderit corporis dolores minima nemo aperiam suscipit?"
			>
				<Bedrock.Text text="The goat" />
				<Bedrock.Header label="Header" />
				<Bedrock.LightButton icon="textures/amethyst_shard.png">
					<div class="flex h-full items-center justify-center text-center">
						<Bedrock.Text
							class="line-clamp-2"
							text="Lorem ipsum dolor sit amet consectetur adipisicing elit. Quisquam, quod."
						/>
					</div>
				</Bedrock.LightButton>
				<Bedrock.LightButton>
					<div class="flex h-full items-center justify-center text-center">
						<Bedrock.Text text="Yes" class="line-clamp-2" />
					</div>
				</Bedrock.LightButton>
				<Bedrock.Text text="Pre" />
				<Bedrock.Divider />
				<Bedrock.Text text="Post" />
				<Bedrock.Toggle label="Toggle" options={{ tooltip: 'My tooltip' }}></Bedrock.Toggle>
				<Bedrock.Dropdown
					label="dropdown"
					items={['one', 'two', 'three']}
					options={{ tooltip: 'hey tooltip' }}
				></Bedrock.Dropdown>
				<Bedrock.Slider
					label="slider"
					minimumValue={0}
					maximumValue={100}
					options={{ tooltip: 'mi tooltip' }}
				/>
				<Bedrock.TextInput label="textinput" placeholderText="placeholder" />
			</Bedrock.LongForm>

			<Bedrock.MessageForm title="bomb" body="Lorem Ipsum"></Bedrock.MessageForm>
		</div>

		<div
			class="flex w-80 flex-none flex-col gap-y-2 overflow-y-auto card preset-filled-surface-100-900 p-4"
		>
			<span>Form Properties</span>
			<div class="ml-4 flex flex-col gap-y-2">
				<span>Form settings</span>
			</div>
			<hr class="hr" />
			<span>Elements</span>
			<div class="flex h-64 flex-col gap-y-2">
				<div class="flex items-center truncate">
					<button
						type="button"
						class="flex-1 truncate rounded-md preset-filled-brand p-2 text-left hover:cursor-pointer"
						>Lorem ipsum dolor sit amet, consectetur adipisicing elit. Distinctio eos pariatur,
						molestiae velit doloremque deserunt odio quam, voluptate quas et repellat maxime modi
						vero quod assumenda voluptatum laboriosam expedita perferendis.</button
					>
					<legend class="badge preset-filled-brand legend">header</legend>
				</div>
				<div class="flex items-center truncate">
					<button
						type="button"
						class="flex-1 truncate rounded-md p-2 text-left hover:cursor-pointer hover:preset-tonal"
					>
						Button
					</button>
					<legend class="badge preset-filled-brand legend">button</legend>
				</div>
			</div>
			<hr class="hr" />
			<div class=""></div>
		</div>
	</div>
</div>

<style>
	.grid-bg {
		background-image:
			linear-gradient(to right, #73737320 1px, transparent 1px),
			linear-gradient(to bottom, #73737320 1px, transparent 1px);
		background-size: 20px 20px;
	}
</style>

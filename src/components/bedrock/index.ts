import Divider from './common/Divider.svelte';
import Header from './common/Header.svelte';
import LightButton from './common/LightButton.svelte';
import NineSlice from './common/NineSlice.svelte';
import BedrockText from './common/Text.svelte';
import LongForm from './form/LongForm.svelte';
import Toggle from './common/Toggle.svelte';
import Dropdown from './common/Dropdown.svelte';
import Slider from './common/Slider.svelte';
import TextInput from './common/TextInput.svelte';
import MessageForm from './form/MessageForm.svelte';

const Bedrock = {
	Divider,
	Dropdown,
	Header,
	LightButton,
	NineSlice,
	Slider,
	Text: BedrockText,
	TextInput,
	Toggle,
	LongForm,
	MessageForm
} as const;
export default Bedrock;

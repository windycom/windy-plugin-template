<img
    class="flag"
    src="https://www.windy.com/img/country-flags/4x3/{country.toLowerCase()}.svg"
    alt={country}
    title={country}
    width="16"
    height="12"
/>

<script lang="ts">
    /** ISO 3166-1 alpha-2 code. */
    export let country: string;
</script>

<style lang="less">
    .flag {
        flex: none;
        width: 16px;
        height: 12px;
        border-radius: 2px;
        vertical-align: -1px;
    }
</style>
